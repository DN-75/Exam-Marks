import 'server-only';
import { getCurrentAccount } from './account';
import { database } from './database';
import { logSubmissionFailure, submissionError } from './submission-errors';
import { transaction } from '@/db/connection';
import { lockCohort, offeringsSql, readOfferings, writeGrades, type CohortStatus } from '@/db/submissions';
import { groupModules, parseGrades, type Grade, type Offering } from '@/domain/grades';
import { calculateGpas, calculateProvisionalGpas, formatGpa } from '@/domain/gpa';
import { calculateSelectionGpa, type Stream } from '@/domain/standings';
import { loadStandings } from './live-standings';
import { readPublishedStudent } from './published-results';

export async function readStudentDashboard() {
  const account = await getCurrentAccount();
  const studentIndex = account?.studentIndex;
  if (!studentIndex) return null;
  return transaction(database(), async (client) => {
    await client.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY');
    const { rows } = await client.query<Offering & { grade: Grade | null; present: boolean; revision: number; status: CohortStatus; preference: Stream | null }>(`
    SELECT o.*, g.grade, g.module_code IS NOT NULL AS present, a.grade_revision AS revision, c.status, p.stream AS preference
    FROM accounts a CROSS JOIN cohort c CROSS JOIN (${offeringsSql}) o
    LEFT JOIN student_grades g ON g.student_index = a.student_index AND g.module_code = o.code
    LEFT JOIN stream_preferences p ON p.student_index = a.student_index
    WHERE a.id = $1 AND a.student_index IS NOT NULL AND c.id = 1
    `, [account.id]);
    if (new Set(rows.map(({ code }) => code)).size !== 21 || rows.some((row) => !row.present)) {
      throw new Error('The saved grade set is incomplete.');
    }
    const offerings = rows.sort((a, b) => a.semester - b.semester || a.code.localeCompare(b.code));
    const grades = new Map(offerings.map(({ code, grade }) => [code, grade]));
    const { status, revision, preference } = rows[0];
    const standings = status === 'Open' ? await loadStandings(client, offerings) : null;
    const saved = status === 'Published' ? await readPublishedStudent(client, studentIndex) : null;
    const { current, semesters } = calculateGpas(offerings, grades);
    const display = saved ?? { current: formatGpa(current), semesters: semesters.map(formatGpa) };
    const selectionGpas = {
      'Cyber Security': formatGpa(calculateSelectionGpa('Cyber Security', offerings, grades, semesters)),
      ICE: formatGpa(calculateSelectionGpa('ICE', offerings, grades, semesters)),
      DSE: formatGpa(calculateSelectionGpa('DSE', offerings, grades, semesters)),
    };
    let provisional = null;
    if (rows.some(({ grade }) => grade === null)) {
      const partial = calculateProvisionalGpas(offerings, grades);
      const current = display.current === null ? formatGpa(partial.current) : null;
      const semesters = partial.semesters.map((gpa, index) => display.semesters[index] === null ? formatGpa(gpa) : null);
      if (current !== null || semesters.some((gpa) => gpa !== null)) provisional = { current, semesters };
    }
    return {
      status, preference: saved ? saved.preference : preference,
      revision: status === 'Open' ? revision : null,
      modules: groupModules(offerings),
      grades: Object.fromEntries(grades),
      current: display.current,
      semesters: display.semesters,
      provisional,
      selectionGpas,
      communicationSkills: offerings.filter(({ code }) => code === 'CS2953').map(({ semester, credits }) => ({ semester, credits })),
      placement: saved ? saved.placement : standings?.placements.get(studentIndex) ?? null,
      cohortRank: saved ? saved.cohortRank : standings?.rank('cgpa_3').find(({ entry }) => entry.index === studentIndex)?.rank ?? null,
      publishedAt: saved?.publishedAt ?? null,
    };
  });
}

export async function saveGrades(form: FormData) {
  try {
    const account = await getCurrentAccount();
    if (!account) return submissionError('AUTH_REQUIRED');
    if (!account.studentIndex) return submissionError('FORBIDDEN');
    const revisionValue = form.get('gradeRevision');
    const revision = Number(revisionValue);
    if (typeof revisionValue !== 'string' || !/^[1-9]\d*$/.test(revisionValue) || !Number.isSafeInteger(revision)) {
      return submissionError('INVALID_INPUT');
    }
    const grades = parseGrades(form, groupModules(await readOfferings(database())));
    if (!grades.valid) return submissionError('INVALID_INPUT', grades.fieldErrors);

    return await transaction(database(), async (client) => {
      if (await lockCohort(client) !== 'Open') return submissionError('SUBMISSIONS_CLOSED');
      const { rows: [student] } = await client.query<{ index: string | null; revision: number }>(`
        SELECT student_index AS index, grade_revision AS revision FROM accounts WHERE id = $1 FOR UPDATE
      `, [account.id]);
      if (!student?.index) return submissionError('FORBIDDEN');
      if (student.revision !== revision) return submissionError('GRADE_FORM_STALE');
      await writeGrades(client, student.index, grades.entries);
      await client.query('UPDATE accounts SET grade_revision = grade_revision + 1 WHERE id = $1', [account.id]);
      return null;
    });
  } catch {
    logSubmissionFailure('save-grades');
    return { ...submissionError('INTERNAL_ERROR'), message: 'We couldn’t save your grades. Try again.' };
  }
}
