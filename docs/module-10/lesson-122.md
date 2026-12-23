# Lesson 122: Mini-project, a course catalog

Module 10, Chapter 3. The goal is one complete page: responsive, with dark mode, and usable for everybody.

## What we build

<DemoFrame name="l122-1/CatalogPage" sizes minHeight="420" />

**Requirements**

1. One column on the phone, more columns on larger screens.
2. On the phone, the menu is behind a button.
3. Light and dark mode.
4. A filter, and details in a dialog.
5. Everything works with the keyboard, and `axe` finds no problems.

We use Tailwind, because then all files fit on this page. Try to rebuild one component with CSS Modules afterwards.

## Plan

**First without a design:** which HTML elements describe this page? Do this **before** the first class:

```text
<header>
  <a>       name of the site
  <button>  menu (only on the phone)
  <nav>     links
<main>
  <h1>
  <fieldset>  filter, with radio buttons
  <p role="status">  number of results
  <ul>
    <li> <article>  picture, <h2>, text, <button> Details
<dialog>    details
<footer>
```

If this structure is correct, most of the accessibility is already done.

## Step 1: tokens

```css
/* src/index.css */
@import "tailwindcss";

@custom-variant dark (&:where(.dark, .dark *));

:root {
  --page: #fafaf9;
  --surface: #ffffff;
  --ink: #1c1917;
  --ink-soft: #57534e;
  --line: #d6d3d1;
  --brand: #4338ca;
  --on-brand: #ffffff;
  color-scheme: light;
}

.dark {
  --page: #171717;
  --surface: #262626;
  --ink: #f5f5f4;
  --ink-soft: #b5b0ab;
  --line: #525252;
  --brand: #a5b4fc;
  --on-brand: #1e1b4b;
  color-scheme: dark;
}

@theme inline {
  --color-page: var(--page);
  --color-surface: var(--surface);
  --color-ink: var(--ink);
  --color-ink-soft: var(--ink-soft);
  --color-line: var(--line);
  --color-brand: var(--brand);
  --color-on-brand: var(--on-brand);
}

@layer base {
  body {
    background: var(--page);
    color: var(--ink);
  }

  :focus-visible {
    outline: 3px solid var(--brand);
    outline-offset: 2px;
  }
}
```

The outline for the keyboard is defined **once** for all elements. So nobody can forget it.

`@layer base` puts these rules before the classes of Tailwind. Rules without a layer would always win against them.

## Step 2: data

```ts
// src/courses.ts
export const levels = ["All", "Beginner", "Advanced"] as const;
export type Level = (typeof levels)[number];

export type Course = {
  id: number;
  title: string;
  level: Exclude<Level, "All">;
  hours: number;
  description: string;
  color: string;
};

export const courses: Course[] = [
  {
    id: 1,
    title: "HTML and CSS",
    level: "Beginner",
    hours: 8,
    description: "Build your first page, and learn how the browser places its elements.",
    color: "from-orange-300 to-rose-500",
  },
  {
    id: 2,
    title: "React basics",
    level: "Beginner",
    hours: 12,
    description: "Components, props and state, with many small exercises.",
    color: "from-sky-300 to-indigo-600",
  },
  {
    id: 3,
    title: "Fast React apps",
    level: "Advanced",
    hours: 6,
    description: "Find slow components, measure them, and make them fast.",
    color: "from-emerald-300 to-teal-700",
  },
  {
    id: 4,
    title: "Accessible forms",
    level: "Advanced",
    hours: 5,
    description: "Forms that work for everybody, also without a mouse.",
    color: "from-fuchsia-300 to-purple-700",
  },
];
```

## Step 3: the header

```tsx
// src/SiteHeader.tsx
import { useEffect, useState } from "react";

const links = ["Courses", "Teachers", "Prices"];

function DarkModeButton() {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
  }, [isDark]);

  return (
    <button
      type="button"
      aria-pressed={isDark}
      onClick={() => setIsDark(!isDark)}
      className="h-11 cursor-pointer rounded-lg border border-line px-3"
    >
      <span aria-hidden="true">{isDark ? "🌙" : "☀️"}</span>{" "}
      <span className="sr-only sm:not-sr-only">Dark mode</span>
    </button>
  );
}

function SiteHeader() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <header className="flex flex-wrap items-center gap-3 border-b border-line pb-4">
      <a href="#top" className="mr-auto text-lg font-bold">
        Learn&amp;Build
      </a>
      <DarkModeButton />
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls="main-menu"
        onClick={() => setIsOpen(!isOpen)}
        className="h-11 cursor-pointer rounded-lg border border-line px-3 md:hidden"
      >
        Menu
      </button>
      <nav
        id="main-menu"
        aria-label="Main"
        className={`${isOpen ? "block" : "hidden"} w-full md:block md:w-auto`}
      >
        <ul className="flex flex-col md:flex-row md:gap-2">
          {links.map((link) => (
            <li key={link}>
              <a
                href={`#${link.toLowerCase()}`}
                onClick={() => setIsOpen(false)}
                className="block rounded-lg px-3 py-2.5 hover:bg-line/50"
              >
                {link}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}

export default SiteHeader;
```

- There is only **one** menu in the HTML. On the phone it is `hidden` or `block`, and from `md` always `block`.
- `hidden` means `display: none`. So the links are also invisible for the keyboard and the screen reader. If you only move a menu out of the picture, people "tab" through invisible links.
- `aria-expanded` tells a screen reader if the menu is open.
- `sr-only` hides a text from the eyes, but not from screen readers. On the phone, there is only space for the icon, but the button keeps its name.
- For the complete dark mode with "system" and saving, take `useTheme` from Lesson 118.

## Step 4: card and dialog

```tsx
// src/CourseCard.tsx
import type { Course } from "./courses";

type Props = { course: Course; onShowDetails: () => void };

function CourseCard({ course, onShowDetails }: Props) {
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface">
      <div className={`h-24 bg-linear-to-br ${course.color}`} />
      <div className="flex flex-1 flex-col p-4">
        <h2 className="text-lg font-semibold">{course.title}</h2>
        <p className="mb-4 text-sm text-ink-soft">
          {course.level}, {course.hours} hours
        </p>
        <button
          type="button"
          aria-label={`Details about ${course.title}`}
          onClick={onShowDetails}
          className="mt-auto h-11 cursor-pointer rounded-lg bg-brand font-semibold text-on-brand"
        >
          Details
        </button>
      </div>
    </article>
  );
}

export default CourseCard;
```

`mt-auto` pushes the button to the bottom. So all buttons in a row are at the same height, also if the titles have different lengths.

Four buttons with the name "Details" would be useless in a list of all buttons. So each one gets its own name. It **starts** with the visible word, for people who use their voice.

```tsx
// src/CourseDialog.tsx
import { useEffect, useRef } from "react";
import type { Course } from "./courses";

type Props = { course: Course; onClose: () => void };

function CourseDialog({ course, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="course-title"
      onClose={onClose}
      className="m-auto w-[min(28rem,calc(100%-2rem))] rounded-2xl border border-line bg-surface p-6 text-ink backdrop:bg-black/60"
    >
      <h2 id="course-title" className="text-xl font-bold">
        {course.title}
      </h2>
      <p className="mt-2 text-ink-soft">{course.description}</p>
      <form method="dialog" className="mt-6 flex justify-end">
        <button className="h-11 cursor-pointer rounded-lg bg-brand px-5 font-semibold text-on-brand">
          Close
        </button>
      </form>
    </dialog>
  );
}

export default CourseDialog;
```

`<form method="dialog">` closes the dialog without any JavaScript. The browser also handles Escape and the focus (Lesson 75).

## Step 5: the page

```tsx
// src/CatalogPage.tsx
import { useState } from "react";
import CourseCard from "./CourseCard";
import CourseDialog from "./CourseDialog";
import SiteHeader from "./SiteHeader";
import { courses, levels } from "./courses";
import type { Course, Level } from "./courses";
import "./index.css";

function CatalogPage() {
  const [level, setLevel] = useState<Level>("All");
  const [selected, setSelected] = useState<Course | null>(null);
  const visible = courses.filter((course) => level === "All" || course.level === level);

  return (
    <div id="top" className="mx-auto max-w-6xl">
      <SiteHeader />

      <main className="py-6">
        <h1 className="text-3xl font-bold md:text-5xl">Find your next course</h1>

        <fieldset className="mt-6">
          <legend className="font-semibold">Level</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {levels.map((item) => (
              <label
                key={item}
                className="flex h-11 cursor-pointer items-center gap-2 rounded-full border border-line px-4 has-checked:border-brand has-checked:font-semibold"
              >
                <input
                  type="radio"
                  name="level"
                  className="accent-brand"
                  checked={level === item}
                  onChange={() => setLevel(item)}
                />
                {item}
              </label>
            ))}
          </div>
        </fieldset>

        <p role="status" className="mt-4 text-ink-soft">
          {visible.length} courses
        </p>

        <ul className="mt-2 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {visible.map((course) => (
            <li key={course.id}>
              <CourseCard course={course} onShowDetails={() => setSelected(course)} />
            </li>
          ))}
        </ul>
      </main>

      <footer className="border-t border-line pt-4 text-sm text-ink-soft">
        Made with React and Tailwind
      </footer>

      {selected && <CourseDialog course={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}

export default CatalogPage;
```

`has-checked:` is a modern prefix: the label changes its look when the radio button **inside** is chosen. No JavaScript is needed for it.

Real radio buttons give you the arrow keys for free. With colored `<div>` elements, you would have to write this code yourself.

## Step 6: test it

```tsx
// src/CatalogPage.test.tsx
// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { afterEach, expect, it } from "vitest";
import CatalogPage from "./CatalogPage";

afterEach(cleanup);

it("filters the courses with the keyboard", async () => {
  const user = userEvent.setup();
  render(<CatalogPage />);

  await user.click(screen.getByRole("radio", { name: "All" }));
  await user.keyboard("{ArrowRight}");

  expect(screen.getByRole("status").textContent).toBe("2 courses");
});

it("tells if the menu is open", async () => {
  const user = userEvent.setup();
  render(<CatalogPage />);
  const button = screen.getByRole("button", { name: "Menu" });

  expect(button.getAttribute("aria-expanded")).toBe("false");
  await user.click(button);
  expect(button.getAttribute("aria-expanded")).toBe("true");
});

it("has no accessibility problems that axe can find", async () => {
  const { container } = render(<CatalogPage />);
  const result = await axe.run(container, {
    rules: { "color-contrast": { enabled: false } },
  });

  expect(result.violations).toEqual([]);
});
```

`getByRole("radio", { name: "All" })` finds an element in the same way as a screen reader: with its kind and its name. If the test can't find it, many users can't either.

**By hand:** use the checklist from Lesson 121, in light **and** dark mode, and at 360, 768 and 1200 pixels.

## Improvements

1. **Easy:** save the dark mode with `useTheme`.
2. **Easy:** a link "Skip to the content" as the first element, visible only with the focus: `sr-only focus:not-sr-only`.
3. **Medium:** put the level into the address (Lesson 87).
4. **Medium:** a search field, with a good message if nothing was found.
5. **Difficult:** build the page again with Material UI. Compare the time, the code, and the size of `dist`.

## Chapter 3 review

**Key takeaways**

- The right HTML element solves most problems for free.
- Everything needs a name, and everything must work with the keyboard.
- Use ARIA only where HTML has no element.
- Tools find only a part of the problems. Try your page yourself.

**Terminology**

| Term | Meaning |
| --- | --- |
| Accessibility (a11y) | Everybody can use the app |
| Screen reader | A program that reads the page aloud |
| Accessible name | The text that a screen reader says for an element |
| ARIA | Additional attributes that describe elements |
| Contrast | The difference in brightness between text and background |
| Focus | The element that receives the keys |

**Knowledge assessment**

1. What is missing in `<div onClick={save}>Save</div>`? Name three things.
2. Which `alt` text does a decorative picture have?
3. Why must the element with `role="status"` be on the page before the message?
4. A test with `axe` finds no problems. Is the page accessible?

::: details Show the answers
1. The focus, the keys Enter and Space, and the information that it is a button.
2. An empty one: `alt=""`.
3. Screen readers announce **changes** in an existing element. A new element is often not noticed.
4. Not necessarily. It only means that the checkable part is correct.
:::

## What is next?

Your apps can now look good and work for everybody. The last four lessons of this module are something larger: **Project 3**, an online shop with a catalog, filters, a cart and a checkout.
