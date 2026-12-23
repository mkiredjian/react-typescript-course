# Lesson 157: Which folder for which file?

Module 14, Chapter 1. The goal is to know the usual folders of a React project, and to use only those that you need.

## What is architecture?

Architecture is not the number of folders. It is the answer to three questions:

1. **Where do I find something?** A new colleague looks for the price calculation. How long does it take?
2. **What can I change without fear?** If I change the cart, what else could break?
3. **What can I delete?** If a feature is no longer needed, is it one folder, or a search through the whole project?

A good structure answers all three quickly. It doesn't matter if it looks modern.

## Start small

This is enough for an app with up to about 15 files:

```text
src/
├── main.tsx
├── App.tsx
├── TaskList.tsx
├── TaskForm.tsx
├── tasks.ts
└── tasks.test.ts
```

No folders at all! You see everything at once. A project with 12 files and 14 folders is harder to understand, not easier.

**Folders are an answer to a problem.** The problem is: "I can't find my way anymore". Before that, you don't need the answer.

## The three stages

| Stage | Files | Structure |
| --- | --- | --- |
| 1 | up to ~15 | Everything in `src` |
| 2 | up to ~50 | A few folders **by type**: `components`, `pages`, `hooks` |
| 3 | more, or several developers | Folders **by feature** |

Why does stage 2 stop working? Look at a shop with 200 files, sorted by type:

```text
src/
├── components/   90 files: CartRow, LoginForm, ProductCard, InvoiceTable...
├── hooks/        40 files: useCart, useLogin, useProducts, useInvoices...
└── api/          20 files: ...
```

You want to change the cart. Its files are in five folders, between files that have nothing to do with it. In Java, it would be one package for all controllers, one for all services, and one for all entities of the whole company.

Sorted by feature, everything about the cart is in `features/cart`. This is the package `com.shop.cart`.

## The folders and their purpose

You will see these names in many projects:

| Folder | Content | When do you need it? |
| --- | --- | --- |
| `assets/` | Images and fonts that are imported in the code | From the first image |
| `components/` | Components for **several** parts of the app | From stage 2. In stage 3 often called `ui/`: buttons, fields, dialogs |
| `pages/` | One component for each address | From stage 2. In stage 3, the page is in its feature |
| `layouts/` | The frame: header, menu, footer | With two or more frames. Before that, one file is enough |
| `hooks/` | Hooks for several parts: `useDebouncedValue` | With the second hook of this kind |
| `api/` or `services/` | Requests to the server | Stage 2. In stage 3, in the feature |
| `types/` | Types that are used everywhere | **Rarely.** A type belongs next to the code that uses it |
| `utils/` or `lib/` | Functions without React: `money.ts`, `http.ts` | With the first function of this kind |
| `context/` | Providers | Stage 2. Later in the feature, or in `app/` |
| `store/` | Redux or Zustand | Stage 2. Later one store file for each feature |
| `routes/` | The list of all addresses | With many addresses. Before that, `App.tsx` |
| `features/` | One folder for each topic of the app | Stage 3 |
| `app/` | What holds everything together: start, routes, frame | Stage 3 |

**`services/` or `api/`?** Both mean the same thing in most projects. Choose one. In Java, a service contains business rules. In React projects, `services` often means only "sends requests". This confuses Java developers, so `api` is the clearer name.

**Two folders that become a mess:** `utils` and `types`. They accept everything, so everything lands there. After two years, `utils/helpers.ts` has 900 lines. Give the files a topic: `lib/money.ts`, `lib/dates.ts`.

## Practice: where does it belong?

The app is a library: people borrow books. It is in stage 3. Choose a folder for each file:

```ts
// src/folderQuestions.ts
export const folders = ["app", "features/books", "features/loans", "ui", "lib"] as const;
export type Folder = (typeof folders)[number];

export type Question = { file: string; purpose: string; answer: Folder; reason: string };

export const questions: Question[] = [
  {
    file: "getFine.ts",
    purpose: "calculates the fine for a late book",
    answer: "features/loans",
    reason: "This is a rule about loans. If loans are deleted, nobody needs it anymore.",
  },
  {
    file: "Button.tsx",
    purpose: "a button in our design",
    answer: "ui",
    reason: "It knows nothing about books, and everybody can use it.",
  },
  {
    file: "formatDate.ts",
    purpose: "2026-12-23 becomes 23 Dec 2026",
    answer: "lib",
    reason: "No React, and no knowledge about the library.",
  },
  {
    file: "BookCard.tsx",
    purpose: "shows the title and the author",
    answer: "features/books",
    reason: "It is a component, but it knows what a book is. So it isn't ui.",
  },
  {
    file: "Layout.tsx",
    purpose: "header with a menu to all areas",
    answer: "app",
    reason: "It must know all features. Only app may do that.",
  },
  {
    file: "useDebouncedValue.ts",
    purpose: "waits until the user stops typing",
    answer: "lib",
    reason: "It is a hook, but a general one. Many projects have lib/ or hooks/ for this.",
  },
];
```

```tsx
// src/FolderQuiz.tsx
import { useState } from "react";
import { folders, questions } from "./folderQuestions";
import type { Folder } from "./folderQuestions";

function FolderQuiz() {
  const [answers, setAnswers] = useState<(Folder | null)[]>(() => questions.map(() => null));
  const correct = questions.filter(({ answer }, index) => answers[index] === answer).length;

  function choose(index: number, folder: Folder) {
    setAnswers((current) => current.with(index, folder));
  }

  return (
    <>
      {questions.map(({ file, purpose, answer, reason }, index) => {
        const chosen = answers[index];
        return (
          <fieldset key={file} style={{ margin: "10px 0" }}>
            <legend>
              <strong>{file}</strong>: {purpose}
            </legend>
            {folders.map((folder) => (
              <button
                key={folder}
                aria-pressed={chosen === folder}
                onClick={() => choose(index, folder)}
              >
                {folder}
              </button>
            ))}
            {chosen && (
              <p>{chosen === answer ? `✅ ${reason}` : "❌ Try again. What does it know?"}</p>
            )}
          </fieldset>
        );
      })}
      <p role="status">
        {correct} of {questions.length} correct
      </p>
    </>
  );
}

export default FolderQuiz;
```

<LiveDemo name="l157-1/FolderQuiz" />

The question that always helps is not "**What kind** of file is it?", but "**What does it know?**"

- It knows nothing about our topic, and has no React components → `lib`
- It knows nothing about our topic, and is visible → `ui`
- It knows one topic → `features/<topic>`
- It knows several topics → `app`

## Names of files

| File | Common name |
| --- | --- |
| Component | `BookCard.tsx`, like the component |
| Hook | `useLoans.ts` |
| Everything else | `loan.ts`, `loansApi.ts` in `camelCase`, or `loans-api.ts` in `kebab-case` |
| Test | `loan.test.ts`, next to the file |

Both styles are fine. The important thing is that the whole project uses the same one. And remember: Windows ignores capital letters in file names, but Linux doesn't. With `kebab-case`, this problem can't happen.

## Common mistakes

| Mistake | Better |
| --- | --- |
| All folders on the first day | The first folder when you miss it |
| Discussing the structure for weeks | Start, and move files later. With TypeScript and tests, this is not dangerous |
| `components/Cart/components/Row/components/Price` | At most two or three levels |
| `types.ts` with all types of the app | Each type next to its code |
| A folder with one file each | One file is enough |

## Exercises

**Exercise 1.** A hobby project has 9 files. A colleague suggests `features/`, `services/`, `context/` and `types/`. What do you say?

**Exercise 2.** Where do these files belong in an online shop? a) `PriceTag.tsx` shows an amount with the currency. b) `useCart.ts`. c) `CheckoutPage.tsx`. d) `routes.tsx`.

**Exercise 3 (practice).** Open Project 3 (Lessons 123 to 126). Which file could be in another folder? Give a reason.

## Solutions

**Exercise 1.** Not yet. All files are visible at once. Four folders would only add clicks.

**Exercise 2.** a) `ui`, if it only knows a number. If it knows discounts and stock, `features/products`. b) `features/cart`. c) `features/checkout`. d) `app`.

**Exercise 3.** For example `lib/server.ts`: it is the practice server and knows products and orders. A folder `mocks/` next to `src` would be more honest.
