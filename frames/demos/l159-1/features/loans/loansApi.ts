import { z } from "zod";
import { request } from "../../lib/http";
import type { Loan } from "./loan";

// The form of the server. Nobody outside of this file knows it.
const loanDto = z.object({
  loan_id: z.number(),
  book: z.object({ id: z.number(), title: z.string() }),
  due_at: z.iso.datetime(),
  ext_count: z.number().nullable(),
  state: z.enum(["OPEN", "RETURNED"]),
});

export function toLoan(dto: z.infer<typeof loanDto>): Loan {
  return {
    id: dto.loan_id,
    bookId: dto.book.id,
    title: dto.book.title,
    dueDate: dto.due_at.slice(0, 10),
    extensions: dto.ext_count ?? 0,
  };
}

export async function fetchOpenLoans(): Promise<Loan[]> {
  const loans = z.array(loanDto).parse(await request("/api/loans"));
  return loans.filter(({ state }) => state === "OPEN").map(toLoan);
}

export async function extendLoan(id: number): Promise<void> {
  await request(`/api/loans/${id}/extend`, { method: "POST" });
}

export async function borrowBook(bookId: number): Promise<void> {
  await request("/api/loans", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ book_id: bookId }),
  });
}
