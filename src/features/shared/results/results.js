// Module results (grades A–F on the transcript): shared by the professor, admin and student portals.

/** Badge tone of a result: pass green, fail red, not graded gray. */
export const resultTone = (result) => (result === 'pass' ? 'green' : result === 'fail' ? 'red' : 'gray');
export const RESULT_LABEL = { pass: 'Pass', fail: 'Fail' };

/** 'B · Very good' from a grade and the scale (the API sends the scale as `grades`). */
export function gradeText(grade, grades = []) {
  if (!grade) return 'Not graded';
  const label = grades.find((g) => g.grade === grade)?.label;
  return label ? `${grade} · ${label}` : grade;
}
