/**
 * NEB's letter grades, for SEE (class 10) and classes 11 and 12
 * (.arch/0008): each band of marks has a grade and a grade point, and a
 * GPA is the grade points averaged by credit hours. Below 35% is NG (not
 * graded), which has no point: a result with an NG has no GPA.
 */

/** Lowest percentage of each band, its grade and grade point, best first. */
export const GRADES: [number, string, number][] = [
  [90, "A+", 4.0],
  [80, "A", 3.6],
  [70, "B+", 3.2],
  [60, "B", 2.8],
  [50, "C+", 2.4],
  [40, "C", 2.0],
  [35, "D", 1.6],
];

export interface Grade {
  grade: string;
  /** null for NG. */
  point: number | null;
}

export function gradeOf(percent: number): Grade {
  const band = GRADES.find(([from]) => percent >= from);
  return band ? { grade: band[1], point: band[2] } : { grade: "NG", point: null };
}

export interface Subject {
  percent: number;
  credit: number;
}

/** The credit-weighted GPA to two decimals, or null if any subject is NG. */
export function gpa(subjects: Subject[]): number | null {
  let points = 0, credits = 0;
  for (const s of subjects) {
    const { point } = gradeOf(s.percent);
    if (point === null) return null;
    points += point * s.credit;
    credits += s.credit;
  }
  return credits ? Math.round((points / credits) * 100) / 100 : null;
}

/** The grade whose point is the highest at or below `point`, and its band of marks. */
export function bandOf(point: number): { grade: string; from: number; to: number } | null {
  const i = GRADES.findIndex(([, , p]) => point >= p);
  if (i < 0) return null;
  return { grade: GRADES[i][1], from: GRADES[i][0], to: i === 0 ? 100 : GRADES[i - 1][0] };
}

export interface Term {
  gpa: number;
  credit: number;
}

/** A CGPA: each term's GPA weighted by its credits, to two decimals. */
export function cgpa(terms: Term[]): number | null {
  const credits = terms.reduce((sum, t) => sum + t.credit, 0);
  if (!credits) return null;
  return Math.round((terms.reduce((sum, t) => sum + t.gpa * t.credit, 0) / credits) * 100) / 100;
}
