export type Expense = { id: number; title: string; amount: number; paidBy: string };

export const people = ["Anna", "Ben", "Carla"];

export function parseAmount(text: string): number {
  return Number(text);
}

export function getBalance(expenses: Expense[], person: string): number {
  const total = expenses.reduce((sum, expense) => sum + expense.amount, 0);
  const paid = expenses
    .filter((expense) => expense.paidBy === person)
    .reduce((sum, expense) => sum + expense.amount, 0);
  return paid - total / people.length;
}

export function sortByAmount(expenses: Expense[]): Expense[] {
  return expenses.sort((a, b) => b.amount - a.amount);
}
