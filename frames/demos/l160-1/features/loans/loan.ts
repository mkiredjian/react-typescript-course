export type Loan = {
  id: number;
  bookId: number;
  title: string;
  dueDate: string; // "2026-12-20"
  extensions: number;
};

const MAX_EXTENSIONS = 2;
const FINE_PER_DAY = 20; // cents
const MAX_FINE = 1000;
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

/** Positive: days left. Negative: days too late. */
export function getDaysLeft(loan: Loan, today: string): number {
  return Math.round((Date.parse(loan.dueDate) - Date.parse(today)) / ONE_DAY_MS);
}

export function getFine(loan: Loan, today: string): number {
  const daysLate = Math.max(0, -getDaysLeft(loan, today));
  return Math.min(daysLate * FINE_PER_DAY, MAX_FINE);
}

export function canExtend(loan: Loan, today: string): boolean {
  return loan.extensions < MAX_EXTENSIONS && getDaysLeft(loan, today) >= 0;
}

/** The most urgent loans first. */
export function sortByUrgency(loans: Loan[]): Loan[] {
  return loans.toSorted((a, b) => a.dueDate.localeCompare(b.dueDate));
}
