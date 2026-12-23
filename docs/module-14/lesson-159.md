# Lesson 159: The layers inside a feature

Module 14, Chapter 1. The goal is to separate the server, the rules and the screen, so that each one can change alone. This lesson also reviews Chapter 1.

## Four jobs

```text
Server ──► loansApi.ts ──► useLoans.ts ──► LoansPage.tsx
           translates       cache, loading    shows
                               │
                            loan.ts
                            rules, without React and without a server
```

| Layer | Question | Knows React? | Knows the server? |
| --- | --- | --- | --- |
| **API** | How does the server speak? | No | Yes |
| **Rules** (domain) | What is true in a library? | No | No |
| **Hooks** | When do we load, and what is in the cache? | Yes | Only through the API layer |
| **Components** | How does it look? | Yes | No |

In Spring, you would call them client/repository, domain, service and controller/view.

A small feature doesn't need four files. `books` in the last lesson has almost no rules. But the direction is always the same: **the rules in the middle know nobody.**

## The server speaks another language

This is what the server of the library really sends:

```json
{
  "loan_id": 17,
  "book": { "id": 2, "title": "Clean Code" },
  "due_at": "2026-12-20T23:59:59Z",
  "ext_count": null,
  "state": "OPEN"
}
```

If you use this form directly, `loan.ext_count ?? 0` and `loan.due_at.slice(0, 10)` soon appear in twenty components. If the server then renames `due_at`, you change twenty files.

So the API layer **translates once**, at the border:

```ts
// src/features/loans/loan.ts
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
```

```ts
// src/features/loans/loansApi.ts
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
```

- **DTO** (data transfer object) is the form on the network, and `Loan` is **our** form. `toLoan` is the mapper, as MapStruct does it in Java.
- `null` from the server becomes `0`. After this line, nobody has to think about it.
- The translation also works in the other direction: `bookId` becomes `book_id`.

**Do you always need this?** No. If the server already sends what you need, as with the books, the Zod schema alone is enough. Translate if the names, the types or the structure disturb you.

## The rules are easy to test

```ts
// src/features/loans/loan.test.ts
import { describe, expect, it } from "vitest";
import { canExtend, getDaysLeft, getFine, sortByUrgency } from "./loan";
import type { Loan } from "./loan";
import { toLoan } from "./loansApi";

const createLoan = (changes: Partial<Loan> = {}): Loan => ({
  id: 1,
  bookId: 2,
  title: "Clean Code",
  dueDate: "2026-12-20",
  extensions: 0,
  ...changes,
});

describe("rules", () => {
  it.each([
    { today: "2026-12-18", days: 2, fine: 0, extend: true },
    { today: "2026-12-20", days: 0, fine: 0, extend: true },
    { today: "2026-12-21", days: -1, fine: 20, extend: false },
    { today: "2027-12-20", days: -365, fine: 1000, extend: false },
  ])("on $today: $days days left, fine $fine", ({ today, days, fine, extend }) => {
    const loan = createLoan();
    expect(getDaysLeft(loan, today)).toBe(days);
    expect(getFine(loan, today)).toBe(fine);
    expect(canExtend(loan, today)).toBe(extend);
  });

  it("can be extended only twice", () => {
    expect(canExtend(createLoan({ extensions: 1 }), "2026-12-01")).toBe(true);
    expect(canExtend(createLoan({ extensions: 2 }), "2026-12-01")).toBe(false);
  });

  it("shows the most urgent loan first", () => {
    const late = createLoan({ id: 5, dueDate: "2026-11-30" });
    expect(sortByUrgency([createLoan(), late])[0]).toBe(late);
  });
});

it("translates the form of the server", () => {
  const dto = {
    loan_id: 17,
    book: { id: 2, title: "Clean Code" },
    due_at: "2026-12-20T23:59:59Z",
    ext_count: null,
    state: "OPEN" as const,
  };
  expect(toLoan(dto)).toEqual(createLoan({ id: 17 }));
});
```

No `render`, no network, no waiting. All tests together need a few milliseconds.

`today` is a parameter everywhere (Lesson 135). The function `createLoan` is called a **test factory**: each test writes only what is important for it.

## Hooks: the connection

```ts
// src/features/loans/useLoans.ts
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { sortByUrgency } from "./loan";
import { borrowBook, extendLoan, fetchOpenLoans } from "./loansApi";

const loansKey = ["loans"];

export function useLoans() {
  return useQuery({ queryKey: loansKey, queryFn: fetchOpenLoans, select: sortByUrgency });
}

export function useLoanCount(): number {
  return useLoans().data?.length ?? 0;
}

export function useExtendLoan() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: extendLoan,
    onSettled: () => queryClient.invalidateQueries({ queryKey: loansKey }),
  });
}

export function useBorrowBook() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: borrowBook,
    onSettled: () => queryClient.invalidateQueries({ queryKey: loansKey }),
  });
}
```

The hooks are thin. They contain no rule and no address. If you change from TanStack Query to something else one day, you change only this file.

## Components: only what is visible

```ts
// src/lib/dates.ts
export const getToday = () => new Date().toISOString().slice(0, 10);

const formatter = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" });

export function formatDate(date: string): string {
  return formatter.format(new Date(date));
}
```

```tsx
// src/features/loans/LoanItem.tsx
import { formatDate } from "../../lib/dates";
import { canExtend, getDaysLeft, getFine } from "./loan";
import type { Loan } from "./loan";
import { useExtendLoan } from "./useLoans";

function LoanItem({ loan, today }: { loan: Loan; today: string }) {
  const extend = useExtendLoan();
  const daysLeft = getDaysLeft(loan, today);
  const fine = getFine(loan, today);

  return (
    <li>
      <span>
        <strong>{loan.title}</strong>
        <br />
        until {formatDate(loan.dueDate)}
        {daysLeft < 0 && `, ${-daysLeft} days late, fine €${(fine / 100).toFixed(2)}`}
        {extend.isError && <span role="alert"> This didn't work.</span>}
      </span>
      {canExtend(loan, today) && (
        <button type="button" disabled={extend.isPending} onClick={() => extend.mutate(loan.id)}>
          Extend
        </button>
      )}
    </li>
  );
}

export default LoanItem;
```

```tsx
// src/features/loans/LoansPage.tsx
import { getToday } from "../../lib/dates";
import QueryView from "../../ui/QueryView";
import LoanItem from "./LoanItem";
import { useLoans } from "./useLoans";

function LoansPage({ today = getToday() }: { today?: string }) {
  const query = useLoans();

  return (
    <>
      <h1>My loans</h1>
      <QueryView query={query}>
        {(loans) =>
          loans.length === 0 ? (
            <p>You have no books at the moment.</p>
          ) : (
            <ul className="list">
              {loans.map((loan) => (
                <LoanItem key={loan.id} loan={loan} today={today} />
              ))}
            </ul>
          )
        }
      </QueryView>
    </>
  );
}

export default LoansPage;
```

Read `LoanItem` again. There is no calculation, and no `ext_count`. It asks `canExtend(loan, today)`, and the answer comes from the rules. If the library allows three extensions from January, you change **one number** in `loan.ts`.

`getToday` uses the date in UTC. For a library in one country, you would take the date of its time zone. Because it is in one place, that is a change of one line too.

<DemoFrame name="l159-1/LoansDemo" sizes minHeight="380" />

::: details The code of the demo

```tsx
// src/LoansDemo.tsx
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import LoansPage from "./features/loans/LoansPage";
import { startDemoServer } from "./demoServer";
import "./app.css";

startDemoServer();
const queryClient = new QueryClient();

function LoansDemo() {
  return (
    <QueryClientProvider client={queryClient}>
      <main>
        <LoansPage />
      </main>
    </QueryClientProvider>
  );
}

export default LoansDemo;
```

```ts
// src/demoServer.ts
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
```

```css
/* src/app.css */
body {
  margin: 0;
  color: #222;
  background: #fff;
  font-family: system-ui, sans-serif;
  line-height: 1.6;
}

main {
  max-width: 34rem;
  margin: 0 auto;
  padding: 1rem;
}

h1 {
  font-size: 1.6rem;
}

nav {
  display: flex;
  gap: 1rem;
  padding: 0.75rem 1rem;
  border-bottom: 1px solid #ddd;
}

a {
  color: #1d4ed8;
  text-decoration: underline;
}

a[aria-current="page"] {
  color: inherit;
  font-weight: bold;
}

button {
  min-height: 2.5rem;
  padding: 0.25rem 0.9rem;
  border: 1px solid #767676;
  border-radius: 0.5rem;
  background: #fff;
  color: inherit;
  font: inherit;
  cursor: pointer;
}

button:disabled {
  opacity: 0.5;
}

input {
  padding: 0.4rem;
  border: 1px solid #767676;
  border-radius: 0.5rem;
  font: inherit;
}

.list {
  padding: 0;
  list-style: none;
}

.list li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.75rem 0;
  border-bottom: 1px solid #ddd;
}
```

:::

"Extend" disappears after the second extension. The late book can't be extended at all.

## Where does a line of code belong?

| The line... | Layer |
| --- | --- |
| contains an address or `ext_count` | API |
| would also be true if the library worked with paper | Rules |
| contains `useQuery`, `invalidateQueries` | Hooks |
| contains `<` | Component |

The second question is the best one for finding rules. "At most two extensions" is true on paper too. "Load again after 30 seconds" isn't.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `useLoans` calculates the fine | Into `loan.ts`. Then it can be tested without React |
| `loan.ts` imports `useQuery` | The rules must not know anybody |
| A mapper that copies ten fields one to one | Leave it out, until there is a difference |
| Types generated from the server are used everywhere | Fine for simple apps. But a change of the server then reaches every component |

## Exercises

**Exercise 1.** Which layer? a) `status === 404 ? null : ...` b) A loan of children's books has no fine. c) A red text for late books. d) `staleTime: 60_000`.

**Exercise 2.** The server now sends `"dueDate": "20.12.2026"` instead of `due_at`. Which files change?

**Exercise 3.** Write the rule: "Three days before the end, show *soon*." Where does it belong, and how do you test it?

## Solutions

**Exercise 1.** a) API. b) Rules. c) Component, but the question "is it late?" is a rule. d) Hooks.

**Exercise 2.** Only `loansApi.ts`: the schema, and `toLoan`, which must turn the text around.

**Exercise 3.** In `loan.ts`:

```ts
export function isDueSoon(loan: Loan, today: string): boolean {
  const daysLeft = getDaysLeft(loan, today);
  return daysLeft >= 0 && daysLeft <= 3;
}
```

Test the limits: -1, 0, 3 and 4 days.

## Chapter 1 review

**Key takeaways**

- Folders are an answer to a problem. Begin without them.
- Ask what a file **knows**, not what kind of file it is.
- Imports go downwards: `app` → `features` → `ui`, `lib`. A linter checks it.
- A feature has one door, `index.ts`.
- Inside, the rules are in the middle. They know neither React nor the server.

**Terminology**

| Term | Meaning |
| --- | --- |
| Feature | A folder for one topic of the app |
| Barrel | A file that only passes on others |
| Alias | A short name for a path, `@/` |
| Domain | The topic with its rules, here: lending books |
| DTO | The form of the data on the network |
| Mapper | Translates between two forms |

**Knowledge assessment**

1. When do you change from folders by type to folders by feature?
2. Why must `ui` not import anything from `features`?
3. What is the advantage of `index.ts` in a feature, and what is the danger of barrels?
4. The server renames a field. How many files should change?
5. How do you recognize a business rule?

::: details Show the answers
1. When a change regularly touches many folders, or when several people work on it. Often at about 50 files.
2. It couldn't be used without this feature anymore, and circles would be possible.
3. It hides the inside, so that you can change it. Large barrels load too much and lead to circular imports.
4. One, the API file of the feature.
5. It would also be true without a computer.
:::
