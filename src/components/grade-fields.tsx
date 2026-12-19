'use client';

import { awaitingOption, gradeHelp, gradeLabel, gradePoints, type Module } from '@/domain/grades';

export function GradeFields({ modules, values, onChange, errors }: {
  modules: Module[];
  values: Record<string, string>;
  onChange: (code: string, value: string) => void;
  errors?: Record<string, string>;
}) {
  return (
    <div className="space-y-6">
      <p className="max-w-[65ch] text-sm text-secondary">{gradeHelp}</p>
      {[1, 2, 3, 'shared'].map((group) => (
        <fieldset key={group} className="min-w-0">
          <legend className="mb-2 font-semibold">{group === 'shared' ? 'Shared modules' : `Semester ${group}`}</legend>
          {group === 'shared' && <p className="mb-3 text-sm text-secondary">Enter the grade once for a module that spans two semesters.</p>}
          {modules.filter(({ semesters }) => group === 'shared' ? semesters.length > 1 : semesters.length === 1 && semesters[0] === group)
            .map(({ code, name, semesters }) => (
              <div key={code} className="grid gap-2 border-t border-rule py-3 sm:grid-cols-[1fr_10rem] sm:items-center">
                <label htmlFor={`grade-${code}`} className="min-w-0 text-sm font-medium">
                  <span className="figures mr-2 text-muted">{code}</span>{name}
                  {semesters.length > 1 && <span className="block text-[0.8125rem] font-normal text-muted">Semesters {semesters.join(' and ')}</span>}
                </label>
                <select className="form-control" id={`grade-${code}`} name={`grade.${code}`} value={values[code] ?? ''}
                  onChange={(event) => onChange(code, event.target.value)} aria-invalid={errors?.[code] ? true : undefined}
                  aria-describedby={errors?.[code] ? `error-${code}` : undefined}>
                  <option value="">Select a grade</option>
                  <option value={awaitingOption}>Awaiting result</option>
                  {Object.keys(gradePoints).map((grade) => <option key={grade} value={grade}>{gradeLabel(grade)}</option>)}
                </select>
                {errors?.[code] && <p id={`error-${code}`} className="text-sm text-danger sm:col-span-2">{errors[code]}</p>}
              </div>
            ))}
        </fieldset>
      ))}
    </div>
  );
}
