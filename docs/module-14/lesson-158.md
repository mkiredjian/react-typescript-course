# Lesson 158: Features with clear borders

Module 14, Chapter 1. The goal is a structure where a change stays in one place, and a tool that watches over it.

## The rule in one picture

```text
        app            knows everything, holds it together
         │
         ▼
      features         each one knows its own topic
     books  loans      they don't know each other
         │
         ▼
      ui   lib         know nothing about our topic
```

**Imports go only downwards.** This single rule is the most important one of the whole module.

| From ↓ may use → | `app` | another feature | `ui`, `lib` |
| --- | --- | --- | --- |
| `app` | ✅ | ✅ through its `index.ts` | ✅ |
| `features/loans` | ❌ | ❌ | ✅ |
| `ui`, `lib` | ❌ | ❌ | ✅ |

Why so strict? Because then you **know** what a change can affect:

- You change something in `features/loans`: only loans and `app` can be affected.
- You change something in `lib`: everything can be affected. So be careful, and write good tests there.
- You delete `features/loans`: TypeScript shows errors only in `app`.

If you know the hexagonal or onion architecture from Java: it is the same thought. The outer parts know the inner ones, but never the other way round.

## Our example

In this module, we build a small library app:

```text
src/
├── main.tsx
├── app/
│   ├── App.tsx            routes
│   ├── Layout.tsx         header with menu
│   └── BooksPage.tsx      connects books and loans
├── features/
│   ├── books/
│   │   ├── index.ts       ← the door
│   │   ├── book.ts
│   │   ├── booksApi.ts
│   │   ├── useBooks.ts
│   │   └── BookList.tsx
│   └── loans/
│       ├── index.ts       ← the door
│       └── ...
├── ui/
│   └── QueryView.tsx
└── lib/
    ├── http.ts
    └── dates.ts
```

Let's look at the general parts and at the first feature:

```ts
// src/lib/http.ts
export async function request(path: string, init?: RequestInit): Promise<unknown> {
  const response = await fetch(path, init);
  if (!response.ok) throw new Error(`${init?.method ?? "GET"} ${path}: status ${response.status}`);
  return response.status === 204 ? null : response.json();
}
```

```tsx
// src/ui/QueryView.tsx
import type { ReactNode } from "react";

type Query<T> = { data: T | undefined; isError: boolean; refetch: () => unknown };

/** Shows loading and errors in the same way everywhere. */
function QueryView<T>({ query, children }: { query: Query<T>; children: (data: T) => ReactNode }) {
  if (query.data !== undefined) return <>{children(query.data)}</>;
  if (!query.isError) return <p>Loading...</p>;

  return (
    <div role="alert">
      <p>This could not be loaded.</p>
      <button type="button" onClick={() => query.refetch()}>
        Try again
      </button>
    </div>
  );
}

export default QueryView;
```

`QueryView` doesn't import TanStack Query. It only says which three properties it needs. That is the principle "D" from Lesson 154.

```ts
// src/features/books/book.ts
export type Book = { id: number; title: string; author: string; isAvailable: boolean };

export function findBooks(books: Book[], search: string): Book[] {
  const text = search.trim().toLowerCase();
  return books.filter(({ title, author }) => `${title} ${author}`.toLowerCase().includes(text));
}
```

```ts
// src/features/books/booksApi.ts
import { z } from "zod";
import { request } from "../../lib/http";
import type { Book } from "./book";

const booksSchema = z.array(
  z.object({ id: z.number(), title: z.string(), author: z.string(), isAvailable: z.boolean() }),
);

export async function fetchBooks(): Promise<Book[]> {
  return booksSchema.parse(await request("/api/books"));
}
```

```ts
// src/features/books/useBooks.ts
import { useQuery } from "@tanstack/react-query";
import { fetchBooks } from "./booksApi";

export const booksKey = ["books"];

export function useBooks() {
  return useQuery({ queryKey: booksKey, queryFn: fetchBooks });
}
```

```tsx
// src/features/books/BookList.tsx
import { useState } from "react";
import type { ReactNode } from "react";
import QueryView from "../../ui/QueryView";
import { findBooks } from "./book";
import type { Book } from "./book";
import { useBooks } from "./useBooks";

/** renderActions: what can be done with a book is decided outside. */
function BookList({ renderActions }: { renderActions?: (book: Book) => ReactNode }) {
  const [search, setSearch] = useState("");
  const query = useBooks();

  return (
    <>
      <label>
        Search{" "}
        <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
      </label>
      <QueryView query={query}>
        {(books) => (
          <ul className="list">
            {findBooks(books, search).map((book) => (
              <li key={book.id}>
                <span>
                  <strong>{book.title}</strong>
                  <br />
                  {book.author}
                  {!book.isAvailable && ", borrowed"}
                </span>
                {renderActions?.(book)}
              </li>
            ))}
          </ul>
        )}
      </QueryView>
    </>
  );
}

export default BookList;
```

What does `BookList` **not** know? That books can be borrowed! It only offers a place for buttons. Lesson 160 shows what `app` does with it.

## The door: `index.ts`

A feature has ten files, but others need only two or three things. They are in `index.ts`:

```ts
// src/features/books/index.ts
export { default as BookList } from "./BookList";
export { booksKey } from "./useBooks";
export type { Book } from "./book";
```

Everybody outside imports from `features/books`, and never from a file inside:

```tsx
import { BookList } from "../features/books";              // ✅ through the door
import BookList from "../features/books/BookList";         // ❌ through the window
```

Everything that isn't in `index.ts` is **private**. You can rename and move it as you like. In Java, this is `public` and package-private, or `exports` in `module-info.java`.

### Be careful with too many of them

A file that only passes on others is called a **barrel**. One for each feature is good. But don't write one for `ui` or `lib` with 80 lines:

- If a test needs one button, it loads all 80 files.
- Circular imports happen easily.
- During development, Vite must load everything.

So: `import Button from "../ui/Button"`, directly from the file. And inside a feature, never import from your own `index.ts`.

## Short paths

`../../../lib/http` is ugly, and it breaks when you move the file. With an alias, it becomes `@/lib/http`:

```json
// tsconfig.app.json
"compilerOptions": {
  "paths": { "@/*": ["./src/*"] }
}
```

```ts
// vite.config.ts
export default defineConfig({
  plugins: [react()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
});
```

Add `import { fileURLToPath } from "node:url";` at the top. **Both files are necessary:** one is for TypeScript, the other one for Vite and Vitest.

A nice rule: `./` inside the feature, and `@/` for everything outside. Then you see at first glance when somebody leaves the feature. The lessons use normal paths, so that you can copy the code without this setting.

## A tool that watches

A rule that is only in a document is forgotten in the third week. Oxlint can check it with every run:

```json
// .oxlintrc.json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "import"],
  "rules": { "import/no-cycle": "error" },
  "overrides": [
    {
      "files": ["src/ui/**", "src/lib/**"],
      "rules": {
        "no-restricted-imports": ["error", { "patterns": [{
          "regex": "/(features|app)(/|$)",
          "message": "ui and lib must not know our topic. Pass the value as a prop."
        }] }]
      }
    },
    {
      "files": ["src/features/**"],
      "rules": {
        "no-restricted-imports": ["error", { "patterns": [{
          "regex": "^\\.\\./[a-z]|/app(/|$)",
          "message": "Features don't know each other. Connect them in src/app."
        }] }]
      }
    },
    {
      "files": ["src/app/**"],
      "rules": {
        "no-restricted-imports": ["error", { "patterns": [{
          "regex": "/features/[^/]+/.+",
          "message": "Use the door of the feature: import from features/<name>."
        }] }]
      }
    }
  ]
}
```

- **`import/no-cycle`** forbids circles: A needs B, and B needs A. They cause strange errors such as "Cannot access 'x' before initialization".
- **`files`** says for which folder a rule is valid.
- **`regex`** describes the forbidden imports. `^\.\./[a-z]` means "exactly one folder up, and then a name". From a file in `features/loans`, this leads to another feature. `../../lib` doesn't match, so it is allowed.

<video controls preload="none" poster="/videos/lesson-158-demo-1.jpg" src="/videos/lesson-158-demo-1.mp4"></video>

If somebody writes `import { booksKey } from "../books";` in `features/loans`, this appears:

```text
src/features/loans/useLoans.ts:4:1: error eslint(no-restricted-imports): '../books' import is
restricted from being used by a pattern. help: Features don't know each other. Connect them in src/app.
```

The message explains the rule at the right moment. This is better than any document.

## What if two features need the same thing?

This is the most frequent question. There are four answers. Try them in this order:

1. **Pass it from above.** `app` gives the loan button to the book list. (Lesson 160)
2. **It is general:** move it down to `lib` or `ui`. For example `formatDate`.
3. **It really is one topic:** put both features together. `cart` and `cartDiscount` were never two features.
4. **Copy it.** Three lines may exist twice (Lesson 153).

If there is a central thing that really everybody needs, for example the logged-in user, a small layer between `features` and `lib` is fine. Many projects call it `entities` or `shared`. Don't start with it.

## How large is a feature?

- **Too small:** `LikeButton` as a feature. It is a part of `products`.
- **Too large:** `shop`, with 80 files.
- **Right:** you can say in one sentence what a user does with it. "Borrow books and give them back."

Good names come from the language of the users: `loans`, `invoices`, `customers`. In Domain-Driven Design, you know this as the ubiquitous language. If a feature is called `dataManager`, the topic isn't clear yet.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `ui/Button.tsx` imports something from `features` | Give it the value as a prop |
| Everything is exported in `index.ts` | Only what is really used outside |
| `features/common` | The same mess as `utils`. Find the topic |
| The rule is only in the README | Oxlint |

## Exercises

**Exercise 1.** Which imports are allowed?

- a) `features/loans/LoanTable.tsx` → `../../ui/Button`
- b) `lib/dates.ts` → `../features/loans`
- c) `app/App.tsx` → `../features/loans/useLoans`
- d) `features/books/BookList.tsx` → `./book`

**Exercise 2.** `features/loans` needs the title of a book. The type `Book` is in `features/books`. What do you do?

**Exercise 3.** What do you have to delete and change if the library no longer lends books?

## Solutions

**Exercise 1.** a) Yes. b) No, upwards. c) No, through the window. Export it in `index.ts`. d) Yes.

**Exercise 2.** A loan needs only the title. So give the type `Loan` its own field `title: string`. The server sends it together with the loan. Two topics may look at the same thing in different ways.

**Exercise 3.** Delete the folder `features/loans`. Then remove the route, the menu item, and the button in `app/BooksPage.tsx`. `features/books` doesn't change at all.
