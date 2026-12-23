# Lesson 161: Decisions, and avoiding needless complexity

Module 14, Chapter 2. The goal is to decide consciously, and to say no to things that you don't need.

## Complexity has a price

Every library, every layer and every rule costs something: somebody must learn it, update it and understand it at three in the morning when something is broken.

There are two kinds of complexity:

- **Necessary:** a library really has fines, extensions and reservations. You can't remove that.
- **Homemade:** three layers for a list with five lines.

A good architect removes the second kind, so that there is room for the first one.

## Reversible or not?

Not every decision needs the same care:

| | Easy to change later | Difficult to change later |
| --- | --- | --- |
| Examples | Folders, names, a small library, Zustand or context | React or Angular, Next.js or Vite, the form of the API, the login |
| How to decide | Quickly. Try it | Slowly. Build a small test, ask others |

Most discussions in teams are about the left column. That is a waste of time.

## When do I add something?

| Thing | Add it when... | Not because... |
| --- | --- | --- |
| Global state (Zustand, Redux) | distant parts really share a value that isn't on the server | "large apps need it" |
| `features/` | a change regularly touches many folders | it looks professional |
| Mapper and DTO | the server speaks differently from you | the book says so |
| Own component library | the third app needs the same buttons | "maybe later" |
| Generic function | the third case is there | it is elegant |
| Micro frontends | several teams must publish separately | the backend has microservices |
| Monorepo | several apps share code | Google does it |

**The question that helps:** "Which problem do we have **today** that this solves?" If the answer begins with "In the future, we could...", wait.

## Vite or Next.js?

This is the first large decision of a new project. Our apps are **SPAs** (single page applications): the server sends an almost empty HTML page, and JavaScript builds everything in the browser. A framework like **Next.js** or React Router in framework mode can create the HTML on the server.

```ts
// src/chooseSetup.ts
export type Needs = {
  mustBeFoundByGoogle: boolean;
  isBehindLogin: boolean;
  changesRarely: boolean;
  hasOwnBackend: boolean;
};

export type Advice = { setup: string; reason: string };

export function chooseSetup(needs: Needs): Advice {
  if (needs.isBehindLogin && !needs.mustBeFoundByGoogle) {
    return {
      setup: "Vite (SPA)",
      reason: "No search engine sees these pages. Static files are simple and cheap to run.",
    };
  }
  if (needs.mustBeFoundByGoogle && needs.changesRarely) {
    return {
      setup: "Static pages (Astro, VitePress or Next.js)",
      reason: "The HTML is created once while building. Nothing is faster.",
    };
  }
  if (needs.mustBeFoundByGoogle) {
    return {
      setup: "A framework with server rendering (Next.js, React Router)",
      reason: "Each visitor and each search engine gets complete, current HTML.",
    };
  }
  return {
    setup: "Vite (SPA)",
    reason: needs.hasOwnBackend
      ? "Your backend already exists. A second server would only be more work."
      : "The simplest start. You can change to a framework if you need one.",
  };
}
```

```tsx
// src/SetupDemo.tsx
import { useState } from "react";
import { chooseSetup } from "./chooseSetup";
import type { Needs } from "./chooseSetup";

const questions: Record<keyof Needs, string> = {
  mustBeFoundByGoogle: "Search engines must find the content",
  isBehindLogin: "Everything is behind a login",
  changesRarely: "The content changes rarely",
  hasOwnBackend: "There is already a backend, for example Spring Boot",
};
const keys = Object.keys(questions) as (keyof Needs)[];

function SetupDemo() {
  const [needs, setNeeds] = useState<Needs>({
    mustBeFoundByGoogle: false,
    isBehindLogin: true,
    changesRarely: false,
    hasOwnBackend: true,
  });
  const { setup, reason } = chooseSetup(needs);

  return (
    <>
      {keys.map((key) => (
        <div key={key}>
          <label>
            <input
              type="checkbox"
              checked={needs[key]}
              onChange={(event) => setNeeds({ ...needs, [key]: event.target.checked })}
            />{" "}
            {questions[key]}
          </label>
        </div>
      ))}
      <p role="status">
        <strong>{setup}</strong>
        <br />
        {reason}
      </p>
    </>
  );
}

export default SetupDemo;
```

<LiveDemo name="l161-1/SetupDemo" />

This is only a rough guide. Real decisions also depend on the team and on where the app will run.

| | Vite SPA | Next.js |
| --- | --- | --- |
| First view | A moment of empty page | Immediately visible |
| Search engines | Google can run JavaScript, others often can't | Complete HTML |
| Where it runs | Any web server for files | Needs a server for dynamic pages |
| Together with Spring Boot | Very simple | A second server between browser and Spring |
| To learn | What you know now | Also: server components, several kinds of caches |

As a Java developer with a Spring backend and an internal app, you usually need **Vite**. An online shop that lives from Google needs a framework. Everything from this course is still true there: components, hooks, TypeScript, tests.

```ts
// src/chooseSetup.test.ts
import { expect, it } from "vitest";
import { chooseSetup } from "./chooseSetup";
import type { Needs } from "./chooseSetup";

const none: Needs = {
  mustBeFoundByGoogle: false,
  isBehindLogin: false,
  changesRarely: false,
  hasOwnBackend: false,
};

it.each<[string, Partial<Needs>, RegExp]>([
  ["an internal tool", { isBehindLogin: true, hasOwnBackend: true }, /Vite \(SPA\)/],
  ["a documentation", { mustBeFoundByGoogle: true, changesRarely: true }, /Static/],
  ["a shop", { mustBeFoundByGoogle: true, hasOwnBackend: true }, /server rendering/],
  ["a first try", {}, /Vite \(SPA\)/],
])("gives advice for %s", (_name, needs, expected) => {
  expect(chooseSetup({ ...none, ...needs }).setup).toMatch(expected);
});
```

## Write down why

In two years, somebody asks: "Why do we use Zustand here?" Nobody remembers. So write a short note, an **ADR** (architecture decision record):

```md
# 3. Zustand for the cart

Date: 23 December 2026. Status: accepted

## Situation
The cart is needed in the header, on product pages and at the checkout.
It must survive a reload. It is not on the server.

## Decision
Zustand with `persist`.

## Alternatives
- Context: every change would render all users of the context.
- Redux Toolkit: more code, and we have only this one global value.

## Consequences
- One more dependency (about 1 kB).
- If the cart moves to the server, we replace it with TanStack Query.
```

Put it into `docs/decisions/` in the project, next to the code. Fifteen lines are enough. The most valuable part is "Alternatives", because it stops the same discussion from coming back every six months.

An ADR is never changed. If you decide differently later, write a new one: "Replaces no. 3".

## Several apps in one repository

A **monorepo** contains several apps and common packages:

```text
apps/
├── shop/          for customers
└── admin/         for employees
packages/
├── ui/            common buttons and fields
└── api-types/     types of the server
```

With npm workspaces, this needs only one entry in the root `package.json`: `"workspaces": ["apps/*", "packages/*"]`. A change in `ui` and in both apps is then **one** commit.

The price: slower checks, and more rules. With one app, you don't need it. **Micro frontends**, where each team publishes a part of the page separately, are one step further. They solve a problem of **teams**, not of code. With fewer than three or four teams, they only bring problems.

## Changing an old app

You often don't start on an empty field. The app is five years old, with class components and folders by type. Please don't write everything again! For a year, you would have two apps, and no new functions.

Better is the **strangler** way, as with old Java monoliths:

1. **Write E2E tests** for the most important ways (Lesson 140). They are your safety net.
2. **Define the target**, with one ADR and the lint rules, first as `"warn"`.
3. **Everything new** is built in the new way.
4. **What you touch anyway**, you move.
5. What nobody touches, stays as it is. It works.

## Signs that something is wrong

| Sign | Possible reason |
| --- | --- |
| A new field in a form changes 12 files | Too many layers |
| Nobody dares to change `utils.ts` | Too much depends on it, and there are no tests |
| New colleagues need weeks for the first change | No clear structure |
| "Only Tom understands this part" | Too clever, or not written down |
| Every pull request has conflicts | Files that are too large, or borders in the wrong place |

Measure it with a simple question: **How many files does a typical change touch?** Look at the last ten commits with `git log --stat -10`.

## Common mistakes

| Mistake | Better |
| --- | --- |
| The structure of a company with 500 developers for a team of three | Your size counts |
| A new library because of an article | Try it in a small side project |
| Deciding everything at the start | Decide as late as it is safe to do so |
| Never deciding | An imperfect decision that all follow is better than five styles |

## Exercises

**Exercise 1.** What do you recommend? a) An internal tool for 20 employees, with a Spring backend. b) A news site. c) Project 1, the to-do app.

**Exercise 2.** Your colleague wants to wrap all TanStack Query hooks in an own layer, "in case we change the library". What are the arguments for and against it?

**Exercise 3 (practice).** Write an ADR for one decision in Project 3: Tailwind, Zustand, or the filters in the address.

## Solutions

**Exercise 1.** a) Vite, with folders by feature if it grows. b) A framework with server rendering, or static pages. c) Vite, without any folders.

**Exercise 2.** For: one place for changes, and components without TanStack Query. Against: such a change is rare, and the own layer usually copies the library anyway, only without its documentation. A compromise is what we did in Lesson 159: one hook for each request (`useLoans`). It has a use today, and as a side effect only a few files know the library.

**Exercise 3.** Compare it with the example above. Does it contain real alternatives, with a reason against each one?
