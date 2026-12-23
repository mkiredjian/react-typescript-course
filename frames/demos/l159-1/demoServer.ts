const inDays = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString();

const books = [
  { id: 1, title: "Effective Java", author: "Joshua Bloch" },
  { id: 2, title: "Clean Code", author: "Robert C. Martin" },
  { id: 3, title: "Refactoring", author: "Martin Fowler" },
  { id: 4, title: "Domain-Driven Design", author: "Eric Evans" },
];

type Dto = { loan_id: number; bookId: number; due_at: string; ext_count: number | null };
let loans: Dto[] = [
  { loan_id: 1, bookId: 1, due_at: inDays(5), ext_count: null },
  { loan_id: 2, bookId: 2, due_at: inDays(-3), ext_count: 1 },
];

function answer(path: string, init?: RequestInit): Response {
  if (path === "/api/books") {
    return Response.json(
      books.map((book) => ({
        ...book,
        isAvailable: !loans.some(({ bookId }) => bookId === book.id),
      })),
    );
  }
  if (path === "/api/loans" && init?.method === "POST") {
    const { book_id: bookId } = JSON.parse(String(init.body));
    if (loans.some((loan) => loan.bookId === bookId)) return new Response(null, { status: 409 });
    loans = [...loans, { loan_id: loans.length + 1, bookId, due_at: inDays(28), ext_count: 0 }];
    return new Response(null, { status: 204 });
  }
  const id = Number(/^\/api\/loans\/(\d+)\/extend$/.exec(path)?.[1]);
  if (id) {
    loans = loans.map((loan) =>
      loan.loan_id === id
        ? { ...loan, due_at: inDays(28), ext_count: (loan.ext_count ?? 0) + 1 }
        : loan,
    );
    return new Response(null, { status: 204 });
  }
  return Response.json(
    loans.map(({ bookId, ...loan }) => {
      const { id: bookNumber, title } = books.find((book) => book.id === bookId)!;
      return { ...loan, book: { id: bookNumber, title }, state: "OPEN" };
    }),
  );
}

/** Replaces the network inside this demo page. */
export function startDemoServer() {
  window.fetch = async (input, init) => {
    await new Promise((resolve) => setTimeout(resolve, 400));
    return answer(String(input), init);
  };
}
