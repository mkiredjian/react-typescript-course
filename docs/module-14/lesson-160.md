# Lesson 160: How features work together

Module 14, Chapter 2. The goal is to connect features without letting them know each other.

## The problem

A list of books needs a button "Borrow". The button belongs to loans. After borrowing, the book is no longer available, and the number in the menu grows.

The quick solution: `BookList` imports `BorrowButton`, and `useBorrowBook` imports `booksKey`. Now books need loans, and loans need books. This is a **circle**. You can't understand, test or delete one without the other.

The good solution: **somebody above both of them** introduces them to each other. That is the job of `app`.

## Way 1: a place for content (slot)

`BookList` from Lesson 158 has the prop `renderActions`. It says: "I show books. What can be done with them, you decide."

The button is in the other feature. It knows only the number of a book, and tells when it is ready:

```tsx
// src/features/loans/BorrowButton.tsx
import { useBorrowBook } from "./useLoans";

type Props = { bookId: number; title: string; onBorrowed?: () => void };

function BorrowButton({ bookId, title, onBorrowed }: Props) {
  const borrow = useBorrowBook();

  return (
    <span>
      <button
        type="button"
        aria-label={`Borrow ${title}`}
        disabled={borrow.isPending || borrow.isSuccess}
        onClick={() => borrow.mutate(bookId, { onSettled: onBorrowed })}
      >
        Borrow
      </button>
      {borrow.isError && <span role="alert"> Somebody was faster.</span>}
    </span>
  );
}

export default BorrowButton;
```

```ts
// src/features/loans/index.ts
export { default as BorrowButton } from "./BorrowButton";
export { default as LoansPage } from "./LoansPage";
export { useLoanCount } from "./useLoans";
```

And `app` puts both together:

```tsx
// src/app/BooksPage.tsx
import { useQueryClient } from "@tanstack/react-query";
import { BookList, booksKey } from "../features/books";
import { BorrowButton } from "../features/loans";

/** Books and loans meet here, and only here. */
function BooksPage() {
  const queryClient = useQueryClient();

  return (
    <>
      <h1>Books</h1>
      <BookList
        renderActions={(book) =>
          book.isAvailable && (
            <BorrowButton
              bookId={book.id}
              title={book.title}
              onBorrowed={() => queryClient.invalidateQueries({ queryKey: booksKey })}
            />
          )
        }
      />
    </>
  );
}

export default BooksPage;
```

Read the last lines like a sentence: "When a book was borrowed, load the books again." This is a rule **between** two features, so it is in `app`.

## Way 2: a small hook for a small piece of information

The menu shows how many books you have at home. It needs one number, not the whole list:

```tsx
// src/app/Layout.tsx
import { NavLink, Outlet } from "react-router";
import { useLoanCount } from "../features/loans";

function Layout() {
  const loanCount = useLoanCount();

  return (
    <>
      <nav aria-label="Main menu">
        <NavLink to="/" end>
          Books
        </NavLink>
        <NavLink to="/loans">My loans ({loanCount})</NavLink>
      </nav>
      <main>
        <Outlet />
      </main>
    </>
  );
}

export default Layout;
```

```tsx
// src/app/App.tsx
import { Route, Routes } from "react-router";
import { LoansPage } from "../features/loans";
import BooksPage from "./BooksPage";
import Layout from "./Layout";

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<BooksPage />} />
        <Route path="loans" element={<LoansPage />} />
        <Route path="*" element={<p>Page not found</p>} />
      </Route>
    </Routes>
  );
}

export default App;
```

`useLoanCount` doesn't send a second request. `LoansPage` and the menu use the same `queryKey`, and TanStack Query shares the answer (Lesson 96).

<DemoFrame name="l160-1/LibraryDemo" sizes minHeight="460" />

Borrow a book: the button disappears, and the number in the menu grows. Two features have reacted, and they don't know each other.

::: details The code of the demo

```tsx
// src/LibraryDemo.tsx
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router";
import App from "./app/App";
import { startDemoServer } from "./demoServer";
import "./app.css";

startDemoServer();
const queryClient = new QueryClient();

function LibraryDemo() {
  return (
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <App />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

export default LibraryDemo;
```

:::

## Way 3: the address

A link is the loosest connection of all:

```tsx
<Link to={`/books?author=${encodeURIComponent(author)}`}>All books by {author}</Link>
```

The sender doesn't need to know who shows this page. The address is the agreement. This also works between two separate apps.

## Way 4: an event

Sometimes one thing has many consequences: after an order, the cart is emptied, a message appears, and statistics are sent. If you know Spring, you think of `ApplicationEventPublisher`.

In React, **you rarely need this**. A callback in `app` shows all consequences in one place:

```tsx
<CheckoutForm
  onOrdered={(order) => {
    clearCart();
    showNotice(`Order ${order.id} was sent`);
    trackOrder(order);
  }}
/>
```

With events, these three lines would be in three files, and nobody could see what happens after an order. Events are useful if the receivers are really unknown, for example plug-ins or several apps on one page.

## Which way do I choose?

| Situation | Way |
| --- | --- |
| Feature A shows something from feature B | Slot: `children` or `render...` |
| Something happens in A, and B must react | Callback, connected in `app` |
| Only a value is needed | A small hook from `index.ts`, used in `app` |
| Jump to another area | Link |
| Both always need each other | Perhaps it is **one** feature |

The last line is important. If you connect more and more, the border is in the wrong place. Remove it.

## Circles

Two files that import each other are often a hidden mistake:

```text
order.ts  ──► customer.ts   (type Customer)
customer.ts ──► order.ts    (function getOrderCount)
```

It can work for months. One day, somebody changes the order of the imports, and there is an error: `Cannot access 'orderSchema' before initialization`. The reason is that one of the two files must start first, and the other isn't ready yet.

Solutions: move the common part into a third file, or turn one direction around (give the value as a parameter). `import/no-cycle` finds them.

## Test the connection

The features are tested alone. Here we check only that they work **together**:

```tsx
// src/app/App.test.tsx
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse, http } from "msw/http";
import { setupServer } from "msw/node";
import { MemoryRouter } from "react-router";
import { afterAll, afterEach, beforeAll, expect, it } from "vitest";
import App from "./App";

let borrowed: number[] = [];

const server = setupServer(
  http.get("/api/books", () =>
    HttpResponse.json([
      { id: 1, title: "Refactoring", author: "Fowler", isAvailable: !borrowed.includes(1) },
    ]),
  ),
  http.get("/api/loans", () =>
    HttpResponse.json(
      borrowed.map((id) => ({
        loan_id: id,
        book: { id, title: "Refactoring" },
        due_at: "2099-01-01T00:00:00Z",
        ext_count: 0,
        state: "OPEN",
      })),
    ),
  ),
  http.post("/api/loans", async ({ request }) => {
    const { book_id } = (await request.json()) as { book_id: number };
    borrowed.push(book_id);
    return new HttpResponse(null, { status: 204 });
  }),
);

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
  borrowed = [];
  server.resetHandlers();
});
afterAll(() => server.close());

function openApp() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

it("updates books, menu and loans after borrowing", async () => {
  const user = openApp();
  await user.click(await screen.findByRole("button", { name: "Borrow Refactoring" }));

  expect(await screen.findByText(/Fowler, borrowed/)).toBeVisible();
  expect(screen.queryByRole("button", { name: /Borrow/ })).not.toBeInTheDocument();

  await user.click(await screen.findByRole("link", { name: "My loans (1)" }));
  expect(screen.getByText("Refactoring")).toBeVisible();
  expect(screen.getByText(/until 1 Jan 2099/)).toBeVisible();
});

it("explains that somebody was faster", async () => {
  server.use(http.post("/api/loans", () => new HttpResponse(null, { status: 409 })));
  const user = openApp();
  await user.click(await screen.findByRole("button", { name: "Borrow Refactoring" }));

  expect(await screen.findByText(/Somebody was faster/)).toBeVisible();
});
```

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `features/loans` invalidates `["books"]` with a text, "so there is no import" | The dependency is still there, only hidden. Use the callback |
| A global store so that features can talk | Then everything knows everything |
| `app` contains rules and calculations | `app` only connects |
| Ten callbacks for one component | Perhaps the border is in the wrong place |

## Exercises

**Exercise 1.** In the list of books, there should also be a star for favorites (feature `favorites`). What do you change?

**Exercise 2.** The feature `loans` should show a message at the top of the page: "Book extended". The message system is in `app`. How does it get there?

**Exercise 3.** Why is `app/BooksPage.tsx` in `app`, but `LoansPage.tsx` in `features/loans`?

## Solutions

**Exercise 1.** Only `app/BooksPage.tsx`: `renderActions` returns both buttons. `features/books` stays as it is.

**Exercise 2.** `LoansPage` gets a prop `onExtended`, and the route in `app` shows the message. If many features need it, the message system is general. Then it belongs into `ui` or `lib`, and everybody may use it.

**Exercise 3.** `LoansPage` needs only loans. `BooksPage` needs books **and** loans.
