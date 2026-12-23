export type Expense = {
  id: number;
  title: string;
  amount: number; // in cents
  paidBy: string;
};

export const people = ["Anna", "Ben", "Carla"];

/** Returns cents, or null if the text isn't an amount. */
export function parseAmount(text: string): number | null {
  const clean = text.trim().replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) return null;
  const cents = Math.round(Number(clean) * 100);
  return cents > 0 ? cents : null;
}

/** The first people pay one cent more if the total can't be divided. */
export function splitEqually(total: number, count: number): number[] {
  const share = Math.floor(total / count);
  const rest = total - share * count;
  return Array.from({ length: count }, (_, index) => share + (index < rest ? 1 : 0));
}

const sum = (expenses: Expense[]) => expenses.reduce((total, { amount }) => total + amount, 0);

export function getBalances(expenses: Expense[]) {
  const shares = splitEqually(sum(expenses), people.length);
  return people.map((person, index) => ({
    person,
    balance: sum(expenses.filter(({ paidBy }) => paidBy === person)) - shares[index],
  }));
}

export function sortByAmount(expenses: Expense[]): Expense[] {
  return expenses.toSorted((a, b) => b.amount - a.amount);
}

export type Deleted = { expense: Expense; index: number };

export function restore(expenses: Expense[], { expense, index }: Deleted): Expense[] {
  return expenses.toSpliced(index, 0, expense);
}

const formatter = new Intl.NumberFormat("en-US", { style: "currency", currency: "EUR" });
export const formatMoney = (cents: number) => formatter.format(cents / 100);
