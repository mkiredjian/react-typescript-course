# Lesson 162: Mini-project, tidy up and extend

Module 14, Chapter 2. The goal is to move a grown project into a good structure, and to prove that it is worth it. This lesson also reviews Chapter 2.

<DemoFrame name="l162-1/LibraryApp" sizes minHeight="480" />

This is the library with a new feature: a wish list. It stays there after a reload.

## 1. The situation

The library app has grown over two years. It works, but every change is annoying:

```text
src/
├── main.tsx
├── App.tsx                routes, menu, and the number of loans
├── api.ts                 all requests, 400 lines
├── types.ts               all types
├── utils.ts               formatDate, getFine, findBooks, canExtend
├── components/
│   ├── BookList.tsx       knows loans, because of the button
│   ├── BorrowButton.tsx
│   ├── LoanItem.tsx
│   └── Loading.tsx
├── hooks/
│   ├── useBooks.ts
│   └── useLoans.ts        loads the books again after borrowing
└── pages/
    ├── BooksPage.tsx
    └── LoansPage.tsx
```

**Question for you:** which files do you open if the fine changes from 20 to 30 cents? And if a book gets a cover picture? Try to answer before you read on.

## 2. The plan

Never move everything at once. After **each** step, the app works, and there is a commit:

| Step | What | Check |
| --- | --- | --- |
| 0 | One E2E test or one app test: borrow a book, see it in the loans | It is green **before** we begin |
| 1 | Create `features/loans`. Move the clear files | `tsc`, tests |
| 2 | Divide `utils.ts` and `types.ts` by topic | `tsc`, tests |
| 3 | Divide `api.ts` | `tsc`, tests |
| 4 | The same for `books` | `tsc`, tests |
| 5 | Cut the connection between books and loans | The app test |
| 6 | `index.ts`, and turn on the lint rules | `oxlint` |

### Step 1: moving files

In VS Code, drag the file into the new folder and answer "Yes" to "Update imports". All imports in the project are corrected. If you use the terminal, `git mv` helps Git to remember the history:

```powershell
mkdir src\features\loans
git mv src\hooks\useLoans.ts src\features\loans\useLoans.ts
git mv src\components\LoanItem.tsx src\features\loans\LoanItem.tsx
npx tsc -b
git commit -am "Move loan files into features/loans"
```

`tsc -b` lists each import that is wrong now. Work through the list, and you are finished. This is the great advantage of TypeScript: moving is boring, but not dangerous.

**Only move in this commit, and change nothing else.** Then Git shows "renamed", and the review takes one minute.

### Step 2: dividing `utils.ts`

For each function, ask: what does it know?

| Function | Goes to |
| --- | --- |
| `formatDate` | `lib/dates.ts` |
| `getFine`, `canExtend` | `features/loans/loan.ts` |
| `findBooks` | `features/books/book.ts` |

After that, `utils.ts` is empty and can be deleted. A good feeling!

### Step 5: the difficult part

`BookList` imports `BorrowButton`, and `useLoans` knows `["books"]`. This is the circle from Lesson 160. The solution is `renderActions` and `onBorrowed`, connected in `app/BooksPage.tsx`.

This is the only step where the code really changes. So do it last, when everything else is in its place.

### Step 6: the watchdog

Now turn on the lint rules from Lesson 158. If there are still violations, begin with `"warn"`, and change to `"error"` when the list is empty.

The result is the project from the last three lessons.

## 3. The proof: a new feature

Was it worth it? A new wish arrives: **"I want to remember books that are borrowed at the moment."**

What do we have to do? A new folder, and the connection in `app`. No existing feature is opened.

```ts
// src/features/wishlist/wishlistStore.ts
import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Wish = { bookId: number; title: string };

type WishlistState = {
  wishes: Wish[];
  toggle: (wish: Wish) => void;
};

export function toggleWish(wishes: Wish[], wish: Wish): Wish[] {
  return wishes.some(({ bookId }) => bookId === wish.bookId)
    ? wishes.filter(({ bookId }) => bookId !== wish.bookId)
    : [...wishes, wish];
}

export const useWishlist = create<WishlistState>()(
  persist(
    (set) => ({
      wishes: [],
      toggle: (wish) => set((state) => ({ wishes: toggleWish(state.wishes, wish) })),
    }),
    { name: "library-wishlist", version: 1 },
  ),
);
```

```tsx
// src/features/wishlist/WishButton.tsx
import { useWishlist } from "./wishlistStore";
import type { Wish } from "./wishlistStore";

function WishButton({ bookId, title }: Wish) {
  const isWished = useWishlist(({ wishes }) => wishes.some((wish) => wish.bookId === bookId));
  const toggle = useWishlist((state) => state.toggle);

  return (
    <button
      type="button"
      aria-pressed={isWished}
      aria-label={`Wish list: ${title}`}
      onClick={() => toggle({ bookId, title })}
    >
      {isWished ? "★" : "☆"}
    </button>
  );
}

export default WishButton;
```

```tsx
// src/features/wishlist/WishlistPage.tsx
import WishButton from "./WishButton";
import { useWishlist } from "./wishlistStore";

function WishlistPage() {
  const wishes = useWishlist((state) => state.wishes);

  return (
    <>
      <h1>Wish list</h1>
      {wishes.length === 0 ? (
        <p>Click on a star to remember a book.</p>
      ) : (
        <ul className="list">
          {wishes.map((wish) => (
            <li key={wish.bookId}>
              {wish.title} <WishButton {...wish} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default WishlistPage;
```

```ts
// src/features/wishlist/index.ts
export { default as WishButton } from "./WishButton";
export { default as WishlistPage } from "./WishlistPage";
```

`Wish` contains the title, and not a whole `Book`. The wish list has its own view of a book, so it needs no import from `features/books`.

Now the connection. In `app`, three files change by a few lines:

```tsx
// src/app/BooksPage.tsx
import { useQueryClient } from "@tanstack/react-query";
import { BookList, booksKey } from "../features/books";
import { BorrowButton } from "../features/loans";
import { WishButton } from "../features/wishlist";

/** Books, loans and wishes meet here, and only here. */
function BooksPage() {
  const queryClient = useQueryClient();

  return (
    <>
      <h1>Books</h1>
      <BookList
        renderActions={({ id, title, isAvailable }) =>
          isAvailable ? (
            <BorrowButton
              bookId={id}
              title={title}
              onBorrowed={() => queryClient.invalidateQueries({ queryKey: booksKey })}
            />
          ) : (
            <WishButton bookId={id} title={title} />
          )
        }
      />
    </>
  );
}

export default BooksPage;
```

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
        <NavLink to="/wishes">Wish list</NavLink>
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
import { WishlistPage } from "../features/wishlist";
import BooksPage from "./BooksPage";
import Layout from "./Layout";

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<BooksPage />} />
        <Route path="loans" element={<LoansPage />} />
        <Route path="wishes" element={<WishlistPage />} />
        <Route path="*" element={<p>Page not found</p>} />
      </Route>
    </Routes>
  );
}

export default App;
```

::: details The start file of the demo

```tsx
// src/LibraryApp.tsx
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router";
import App from "./app/App";
import { startDemoServer } from "./demoServer";
import "./app.css";

startDemoServer();
const queryClient = new QueryClient();

function LibraryApp() {
  return (
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <App />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

export default LibraryApp;
```

:::

## 4. The tests

```tsx
// src/features/wishlist/wishlist.test.tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it } from "vitest";
import WishButton from "./WishButton";
import WishlistPage from "./WishlistPage";
import { toggleWish, useWishlist } from "./wishlistStore";

const wish = { bookId: 2, title: "Clean Code" };

beforeEach(() => {
  useWishlist.setState({ wishes: [] });
});

it("adds and removes a wish", () => {
  expect(toggleWish([], wish)).toEqual([wish]);
  expect(toggleWish([wish], wish)).toEqual([]);
});

it("connects the button and the page", async () => {
  const user = userEvent.setup();
  render(
    <>
      <WishButton {...wish} />
      <WishlistPage />
    </>,
  );
  expect(screen.getByText(/Click on a star/)).toBeVisible();

  await user.click(screen.getByRole("button", { name: "Wish list: Clean Code" }));

  expect(screen.getByRole("listitem")).toHaveTextContent("Clean Code");
  expect(localStorage.getItem("library-wishlist")).toContain("Clean Code");
});
```

The test for borrowing from Lesson 160 stays unchanged, and it is still green.

## 5. Count

I checked it with the finished project:

| Change | Existing files that change |
| --- | --- |
| New feature "wish list" | 3, all in `app` |
| Fine from 20 to 30 cents | 1: `loan.ts` (and its test) |
| The server renames `due_at` | 1: `loansApi.ts` (and the test data) |
| Remove the wish list again | Delete 1 folder, and TypeScript shows errors in 2 files of `app` |

For the last line, I really deleted the folder `features/wishlist`. This is what `tsc` reports:

```text
src/app/App.tsx(3,30): error TS2307: Cannot find module '../features/wishlist' or its
corresponding type declarations.
src/app/BooksPage.tsx(4,28): error TS2307: Cannot find module '../features/wishlist' or its
corresponding type declarations.
```

Two errors, both in `app`. Then you remove the menu item in `Layout.tsx`, which is only a text, so TypeScript can't find it. That is a good reason for an E2E test, or for a list of all addresses in one place (`paths`, Lesson 90).

## 6. Common problems

| Problem | Solution |
| --- | --- |
| After moving, a test can't find its file | `vi.mock("./path")` isn't always corrected by VS Code. Search for it |
| Works on Windows, but not on the server | Capital letters: `Loans/` or `loans/`? Rename with `git mv` in two steps |
| Conflicts with the work of colleagues | Announce it, move on one quiet day, and keep the steps small |
| "Where does this go?" for the same file again and again | It does two things. Divide it |

## 7. Improvements

1. **Easy:** the number of wishes in the menu.
2. **Medium:** a wish disappears automatically when the book is borrowed. In which file does this belong?
3. **Medium:** give the alias `@/` a try, and change the lint rules so that they still work.
4. **Difficult:** a feature `reservations` with a queue: who gets the book next? Write the rules first, with tests, without React.

::: details Hint for improvement 2
It is a rule between loans and wishes, so it belongs into `app/BooksPage.tsx`, in `onBorrowed`. The feature `wishlist` must export a function to remove a wish.
:::

## Chapter 2 review

**Key takeaways**

- Features don't know each other. `app` introduces them: with slots, callbacks and small hooks.
- Add something when you have the problem, and not before.
- Think long about decisions that are difficult to change, and briefly about all others.
- Write down the reasons.
- Change old projects in small steps, and separate moving from changing.

**Terminology**

| Term | Meaning |
| --- | --- |
| Slot | A place in a component for content from outside |
| SPA | An app that is built completely in the browser |
| Server rendering | The server creates the HTML |
| ADR | A short note about a decision and its reasons |
| Monorepo | Several apps and packages in one repository |
| Strangler | Replacing an old app piece by piece |

**Knowledge assessment**

1. Feature A must react to something in feature B. Where is this connection written?
2. An internal tool behind a login, with a Spring backend: Vite or Next.js? Why?
3. Why do you move files in a commit of their own?
4. What is the most important part of an ADR?
5. How do you measure if your structure is good?

::: details Show the answers
1. In `app`, usually as a callback.
2. Vite. Search engines don't need to see it, the backend exists, and files are easy to host.
3. Git then recognizes them as "renamed", the review is short, and mistakes are easy to find.
4. The alternatives and the reasons against them.
5. With the number of files that a typical change touches, and by whether you can delete a feature.
:::

## Module 14 is complete

You can build an app that stays understandable when it grows. Now you use everything together: in **Project 4**, you build an admin dashboard with login, tables, forms and roles.
