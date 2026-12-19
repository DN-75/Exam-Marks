export const gradePoints = {
  'A+': 400, A: 400, 'A-': 370, 'B+': 330, B: 300, 'B-': 270,
  'C+': 230, C: 200, 'C-': 170, D: 100, F: 0, 'I-we': 0, 'I-ca': 0, N: null, W: null, medical_absence: 0,
} as const;

export type Grade = keyof typeof gradePoints;
export type GradeEntry = { moduleCode: string; grade: Grade | null };
export type Module = { code: string; name: string; semesters: number[] };
export type Offering = { code: string; name: string; semester: number; credits: number };

export const awaitingOption = 'awaiting';
export const gradeHelp = 'I-we means incomplete written exam. I-ca means incomplete continuous assessments. N means academic concession. W means withdrawn. Medical absence counts as zero points and includes the module’s credits in your GPA.';

export function gradeLabel(grade: string) {
  return grade === 'medical_absence' ? 'Medical absence' : grade;
}

export function groupModules(offerings: Offering[]): Module[] {
  const modules = new Map<string, Module>();
  for (const { code, name, semester } of offerings) {
    const existing = modules.get(code);
    if (existing) existing.semesters.push(semester);
    else modules.set(code, { code, name, semesters: [semester] });
  }
  return [...modules.values()];
}

export function parseGrades(form: FormData, modules: Module[]) {
  const choices = new Map<string, FormDataEntryValue[]>();
  for (const [key, value] of form) {
    if (!key.startsWith('grade.')) continue;
    const code = key.slice(6);
    choices.set(code, [...(choices.get(code) ?? []), value]);
  }
  const entries: GradeEntry[] = [];
  const fieldErrors: Record<string, string> = {};
  const approvedCodes = new Set(modules.map(({ code }) => code));
  const unknown = [...choices.keys()].some((code) => !approvedCodes.has(code));
  for (const { code, name } of modules) {
    const values = choices.get(code);
    const grade = values?.[0];
    if (values && values.length !== 1) fieldErrors[code] = `Choose an option from the list for ${name}.`;
    else if (grade === undefined || grade === '') fieldErrors[code] = `Choose a result option for ${name}.`;
    else if (grade === awaitingOption) entries.push({ moduleCode: code, grade: null });
    else if (typeof grade === 'string' && Object.hasOwn(gradePoints, grade)) entries.push({ moduleCode: code, grade: grade as Grade });
    else fieldErrors[code] = `Choose an option from the list for ${name}.`;
  }
  return { entries, fieldErrors, valid: !unknown && entries.length === modules.length };
}
