# Lesson 121: Accessibility

Module 10, Chapter 3. The goal is to build apps that everybody can use: with a keyboard, with a screen reader, or with weak eyes.

## Who is it for?

- Blind people use a **screen reader**. It reads the page aloud.
- Many people can't use a mouse, for example after an accident, or because their hands shake.
- About one in twelve men sees some colors differently.
- And you: with a broken touchpad, in bright sunlight, or with a baby on your arm.

Accessibility is often shortened to **a11y** (11 letters between the a and the y). In many countries it is also the **law** for public websites and shops.

The good news: most of it is free, if you use HTML correctly.

## See the difference

Both cards look the same. **Put the mouse away** and use only the keyboard: Tab, Enter and Space.

```css
/* src/a11y.css */
.pair {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 16px;
}

.box {
  padding: 16px;
  border: 1px solid #d1d5db;
  border-radius: 12px;
}

.box .title {
  margin: 0 0 8px;
  font-size: 1.1rem;
  font-weight: 700;
}

.box .field {
  display: block;
  margin-bottom: 8px;
}

.box input {
  box-sizing: border-box;
  width: 100%;
  padding: 8px;
  border: 1px solid #6b7280;
  border-radius: 6px;
  font: inherit;
}

.box .action {
  display: inline-block;
  padding: 8px 16px;
  border: 0;
  border-radius: 8px;
  background: #0f766e;
  color: white;
  font: inherit;
  cursor: pointer;
}

.box .action:focus-visible,
.box input:focus-visible {
  outline: 3px solid #f59e0b;
  outline-offset: 2px;
}

.error-text {
  color: #b91c1c;
}
```

```tsx
// src/CompareDemo.tsx
import { useState } from "react";
import type { SubmitEvent } from "react";
import "./a11y.css";

function BadForm() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  return (
    <div className="box">
      <div className="title">Newsletter (bad)</div>
      <input
        placeholder="Email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
      />
      <br />
      <br />
      <div
        className="action"
        onClick={() => setMessage(email.includes("@") ? "Thank you!" : "Error")}
      >
        Subscribe
      </div>
      <div className="error-text">{message}</div>
    </div>
  );
}

function GoodForm() {
  const [error, setError] = useState("");
  const [isDone, setIsDone] = useState(false);

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email"));
    const isValid = email.includes("@");
    setError(isValid ? "" : "Please enter an email address with an @.");
    setIsDone(isValid);
  }

  return (
    <section className="box" aria-labelledby="newsletter-title">
      <h2 className="title" id="newsletter-title">
        Newsletter (good)
      </h2>
      <form onSubmit={handleSubmit} noValidate>
        <label className="field">
          Email
          <input
            name="email"
            type="email"
            autoComplete="email"
            aria-invalid={error !== ""}
            aria-describedby="newsletter-error"
          />
        </label>
        <p className="error-text" id="newsletter-error">
          {error}
        </p>
        <button className="action">Subscribe</button>
        <p role="status">{isDone && "Thank you! Please check your emails."}</p>
      </form>
    </section>
  );
}

function CompareDemo() {
  return (
    <div className="pair">
      <BadForm />
      <GoodForm />
    </div>
  );
}

export default CompareDemo;
```

<DemoFrame name="l121-1/CompareDemo" />

With the keyboard, you can't press "Subscribe" on the left at all. What is wrong?

| Left | Right |
| --- | --- |
| `<div onClick>`: no focus, no Enter key, no "button" for screen readers | `<button>` |
| Only a placeholder. It disappears while you type | `<label>` |
| The title is a normal text | `<h2>` |
| "Error": but what is wrong? | An exact sentence, connected with the field |
| Enter in the field does nothing | `<form onSubmit>` |
| The message appears silently | `role="status"` is read aloud |

## Rule 1: use the right element

| You need | Use | Not |
| --- | --- | --- |
| Something happens on this page | `<button>` | `<div onClick>` |
| Go to another page | `<a href>` or `<Link>` | `<button onClick={navigate}>` |
| A list | `<ul>` and `<li>` | Many `<div>` |
| A table with data | `<table>`, `<th>` | A grid of `<div>` |
| A choice of a few options | `<input type="radio">` in a `<fieldset>` | Colored boxes |

`<button>` can be focused, reacts to Enter and Space, can be disabled, and announces itself. For a `<div>`, you would have to build all of this again.

**The structure of a page:** `<header>`, `<nav>`, `<main>`, `<footer>`. Screen reader users jump from area to area with them, and also from heading to heading. So use `<h1>` once, and don't jump from `<h2>` to `<h4>`. The size is a question of CSS, not of the level.

## Rule 2: everything has a name

A screen reader reads the **name** and the **kind**: "Close, button". Where does the name come from?

```tsx
<button>Save</button>                               // the text
<button aria-label="Close">✕</button>               // no text: aria-label
<label>City <input /></label>                       // the label
<img src="team.jpg" alt="Five people in an office" /> // the alt text
<img src="line.svg" alt="" />                       // only decoration: empty, but not missing
```

**What is a good `alt` text?** Imagine you describe the page on the telephone. Say what is important in the picture **here**. Never start with "Picture of".

The visible text and `aria-label` should not say different things. People who control the computer with their voice say what they **see**.

## Rule 3: the keyboard

1. Press Tab from the top to the bottom. Can you reach **everything** that is clickable?
2. Do you always see where you are? Never write `outline: none` without a replacement. `:focus-visible` shows the frame only for keyboard users.
3. Is the order logical? It follows the HTML, not the CSS. Don't use `tabIndex` with numbers above 0.
4. After opening a dialog, is the focus inside? And after closing, back at the button? `<dialog>` with `showModal()` does both (Lesson 75).

## Rule 4: contrast and color

- Normal text needs a contrast of at least **4.5 : 1** to the background, and large text 3 : 1. In the Chrome DevTools, click on the color of a text to see the value.
- Light gray text on white is the most frequent mistake on the whole web.
- Never use **only** color for an information. "The red fields are wrong" doesn't help someone who can't see red. Add a text or an icon.

## ARIA: only if HTML isn't enough

**ARIA** attributes describe things that HTML doesn't know. The first rule of ARIA is: *don't use ARIA if there is an HTML element for it.* Wrong ARIA is worse than none.

These are useful in React apps:

| Attribute | Example |
| --- | --- |
| `aria-expanded` | A button that opens a menu: is it open? |
| `aria-pressed` | A button that stays on: "Bold" |
| `aria-current="page"` | The active link. `NavLink` does it for you |
| `aria-invalid`, `aria-describedby` | A field with an error, and where the message is |
| `aria-hidden="true"` | An icon that should not be read |
| `role="status"`, `role="alert"` | Messages that are read when they change |

In React, `aria-` attributes are written with a hyphen, and `aria-expanded={false}` creates `aria-expanded="false"`, which is important here.

**Messages:** the element with `role="status"` should already be on the page, and only its **text** changes. An element that appears together with its text is often not announced. `role="alert"` interrupts the user, so use it only for errors.

## Example: tabs

There is no HTML element for tabs. So this is a case for ARIA, and for keyboard code of our own:

```tsx
// src/Tabs.tsx
import { useId, useRef, useState } from "react";
import type { KeyboardEvent, ReactNode } from "react";

type Tab = { id: string; title: string; content: ReactNode };

function Tabs({ label, tabs }: { label: string; tabs: Tab[] }) {
  const [selected, setSelected] = useState(0);
  const buttonsRef = useRef<(HTMLButtonElement | null)[]>([]);
  const baseId = useId();

  function handleKeyDown(event: KeyboardEvent) {
    const last = tabs.length - 1;
    const targets: Record<string, number | undefined> = {
      ArrowRight: selected === last ? 0 : selected + 1,
      ArrowLeft: selected === 0 ? last : selected - 1,
      Home: 0,
      End: last,
    };
    const next = targets[event.key];
    if (next === undefined) return;

    event.preventDefault();
    setSelected(next);
    buttonsRef.current[next]?.focus();
  }

  return (
    <div>
      <div role="tablist" aria-label={label} className="tablist" onKeyDown={handleKeyDown}>
        {tabs.map((tab, index) => (
          <button
            key={tab.id}
            ref={(element) => {
              buttonsRef.current[index] = element;
            }}
            type="button"
            role="tab"
            id={`${baseId}-tab-${tab.id}`}
            aria-selected={index === selected}
            aria-controls={`${baseId}-panel-${tab.id}`}
            tabIndex={index === selected ? 0 : -1}
            onClick={() => setSelected(index)}
          >
            {tab.title}
          </button>
        ))}
      </div>
      {tabs.map((tab, index) => (
        <div
          key={tab.id}
          role="tabpanel"
          id={`${baseId}-panel-${tab.id}`}
          aria-labelledby={`${baseId}-tab-${tab.id}`}
          hidden={index !== selected}
          tabIndex={0}
          className="tabpanel"
        >
          {tab.content}
        </div>
      ))}
    </div>
  );
}

export default Tabs;
```

```css
/* src/tabs.css */
.tablist {
  display: flex;
  gap: 4px;
  border-bottom: 1px solid #d1d5db;
}

.tablist button {
  padding: 8px 16px;
  border: 0;
  border-bottom: 3px solid transparent;
  background: none;
  font: inherit;
  cursor: pointer;
}

.tablist button[aria-selected="true"] {
  border-color: #0f766e;
  font-weight: 700;
}

.tablist button:focus-visible,
.tabpanel:focus-visible {
  outline: 3px solid #f59e0b;
}

.tabpanel {
  padding: 16px 8px;
}
```

```tsx
// src/TabsDemo.tsx
import Tabs from "./Tabs";
import "./tabs.css";

function TabsDemo() {
  return (
    <Tabs
      label="Product information"
      tabs={[
        { id: "about", title: "Description", content: "A lamp made of oak and steel." },
        { id: "size", title: "Size", content: "40 cm high, 1.2 kg" },
        { id: "reviews", title: "Reviews", content: "4.8 of 5 stars" },
      ]}
    />
  );
}

export default TabsDemo;
```

<DemoFrame name="l121-2/TabsDemo" />

Press Tab until a tab has the focus, then use the arrow keys, Home and End.

- With Tab you reach the **group** only once (`tabIndex` 0 and -1), and the arrows move inside. This is what keyboard users expect.
- The CSS uses `[aria-selected="true"]`. So the look and the information for the screen reader can never be different.

How do you know what is expected? The **ARIA Authoring Practices Guide** of the W3C describes tabs, menus, comboboxes and many more with all keys. For difficult ones, use a library, such as Radix, React Aria or Material UI.

## Movement

Some people get dizzy or sick from animations. They can turn them off in their operating system. Respect it:

```css
@media (prefers-reduced-motion: reduce) {
  * {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

In Tailwind, there are the prefixes `motion-reduce:` and `motion-safe:`.

## Checking automatically

The library **axe** finds many mistakes. It works in your tests:

```powershell
npm install --save-dev axe-core
```

```tsx
// src/a11y.test.tsx
// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import axe from "axe-core";
import { afterEach, expect, it } from "vitest";
import Tabs from "./Tabs";

afterEach(cleanup);

async function findProblems(container: Element) {
  const result = await axe.run(container, { rules: { "color-contrast": { enabled: false } } });
  return result.violations.map((violation) => violation.id);
}

it("finds a field without a label and an image without a text", async () => {
  const { container } = render(
    <form>
      <input name="city" />
      <img src="map.png" />
    </form>,
  );

  expect(await findProblems(container)).toEqual(["image-alt", "label"]);
});

it("finds no problems in the tabs", async () => {
  const { container } = render(
    <Tabs label="Info" tabs={[{ id: "a", title: "One", content: "First" }]} />,
  );

  expect(await findProblems(container)).toEqual([]);
});
```

The test environment jsdom doesn't draw anything, so contrast can't be checked there. For this, use the browser extension **axe DevTools**, or **Lighthouse** in Chrome.

**A tool finds only a part of the problems.** It sees that an `alt` text exists, but not that it is nonsense. So also do this:

1. Use your page for five minutes without a mouse.
2. Zoom to 200 %.
3. Listen to it once with a screen reader. On Windows, **NVDA** is free. The built-in one starts with `Ctrl + Win + Enter`.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `<div onClick>` | `<button>` |
| `outline: none` | `:focus-visible` with your own outline |
| A placeholder instead of a label | `<label>` |
| Links with the text "Click here" | The text says where it leads |
| `aria-label` on a `<div>` without a role | It is usually ignored. Use a real element |

## Exercises

**Exercise 1.** Improve this: `<span className="icon" onClick={onDelete}>🗑️</span>`

**Exercise 2.** Which `alt` text? (a) The photo of a product in a shop. (b) A colored line between two chapters. (c) A magnifying glass inside a button that already has the text "Search".

**Exercise 3.** A form shows errors only with a red border. Name two problems.

## Solutions

**Exercise 1.**

```tsx
<button type="button" aria-label="Delete" onClick={onDelete}>
  <span aria-hidden="true">🗑️</span>
</button>
```

In a list, say **what** is deleted: ``aria-label={`Delete ${product.name}`}``.

**Exercise 2.** (a) A description, such as "Oak desk with two drawers". (b) `alt=""`. (c) `alt=""` or `aria-hidden`, because the text already says it.

**Exercise 3.** People who can't see red don't notice it. And nobody learns **what** is wrong. A screen reader also says nothing. Add a text with `aria-describedby`, and `aria-invalid`.
