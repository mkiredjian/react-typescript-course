# Lesson 136: Testing components with Testing Library

Module 12, Chapter 2. The goal is to test a component the way a person uses it.

## The most important idea

A user doesn't know your state, your hooks or your CSS classes. A user sees text, and clicks on things. **Testing Library** gives you only this view, on purpose. So the test says "click on the button *Buy*", and not "call `handleBuy`". You can rewrite the whole component, for example with `useReducer` instead of `useState`. As long as the user sees the same, the test stays green.

## Install and configure

```powershell
npm install --save-dev jsdom @testing-library/react @testing-library/dom @testing-library/user-event @testing-library/jest-dom
```

| Package | Purpose |
| --- | --- |
| `jsdom` | An imitation of a browser page. Node.js has none |
| `@testing-library/react` | Shows a component: `render` |
| `@testing-library/dom` | Finds elements: `screen`. The React package needs it |
| `@testing-library/user-event` | Clicks and types like a person |
| `@testing-library/jest-dom` | More matchers: `toBeVisible`, `toBeDisabled` |

In the projects, we wrote `// @vitest-environment jsdom` and `afterEach(cleanup)` into each file. Now we do it once for all tests:

```ts
// vite.config.ts
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    setupFiles: "./src/setupTests.ts",
    include: ["src/**/*.test.{ts,tsx}"],
    restoreMocks: true,
  },
});
```

```ts
// src/setupTests.ts
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

afterEach(() => cleanup());
```

- `defineConfig` comes from **`vitest/config`** now. The version from `vite` doesn't know `test`.
- `setupFiles` runs before each test file. `cleanup` removes the component from the page, so that the next test starts empty.
- `restoreMocks` puts replaced functions back automatically (Lesson 135).
- `include` limits Vitest to `src`. Later, there are Playwright tests in another folder, and Vitest must not touch them.

## The component

```ts
// src/money.ts
const formatter = new Intl.NumberFormat("en-US", { style: "currency", currency: "EUR" });

export function formatMoney(cents: number): string {
  return formatter.format(cents / 100);
}
```

```tsx
// src/TicketPicker.tsx
import { useState } from "react";
import { formatMoney } from "./money";
import { getTotal } from "./price";

type Props = {
  ticketPrice: number;
  available: number;
  isBusy?: boolean;
  onBuy: (choice: { quantity: number; isStudent: boolean }) => void;
};

function TicketPicker({ ticketPrice, available, isBusy = false, onBuy }: Props) {
  const [quantity, setQuantity] = useState(1);
  const [isStudent, setIsStudent] = useState(false);

  if (available === 0) return <p>Sold out</p>;

  return (
    <div>
      <p>
        <button
          type="button"
          aria-label="One ticket less"
          disabled={quantity === 1}
          onClick={() => setQuantity(quantity - 1)}
        >
          −
        </button>{" "}
        <output aria-label="Number of tickets">{quantity}</output>{" "}
        <button
          type="button"
          aria-label="One ticket more"
          disabled={quantity === available}
          onClick={() => setQuantity(quantity + 1)}
        >
          +
        </button>
      </p>
      <label>
        <input
          type="checkbox"
          checked={isStudent}
          onChange={(event) => setIsStudent(event.target.checked)}
        />{" "}
        I am a student
      </label>
      <p>Total: {formatMoney(getTotal({ ticketPrice, quantity, isStudent }))}</p>
      <button type="button" disabled={isBusy} onClick={() => onBuy({ quantity, isStudent })}>
        {isBusy ? "Sending..." : "Buy"}
      </button>
    </div>
  );
}

export default TicketPicker;
```

`<output>` is the HTML element for a result that changes. A screen reader reads the new number.

## The tests

```tsx
// src/TicketPicker.test.tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import TicketPicker from "./TicketPicker";

it("starts with one ticket", () => {
  render(<TicketPicker ticketPrice={4500} available={3} onBuy={vi.fn()} />);

  expect(screen.getByRole("status", { name: "Number of tickets" })).toHaveTextContent("1");
  expect(screen.getByText("Total: €45.00")).toBeVisible();
});

it("calculates the total for more tickets", async () => {
  const user = userEvent.setup();
  render(<TicketPicker ticketPrice={4500} available={3} onBuy={vi.fn()} />);

  await user.click(screen.getByRole("button", { name: "One ticket more" }));
  await user.click(screen.getByRole("checkbox", { name: "I am a student" }));

  expect(screen.getByText("Total: €72.00")).toBeVisible();
});

it("doesn't sell more tickets than there are", async () => {
  const user = userEvent.setup();
  render(<TicketPicker ticketPrice={4500} available={2} onBuy={vi.fn()} />);
  const more = screen.getByRole("button", { name: "One ticket more" });
  const less = screen.getByRole("button", { name: "One ticket less" });

  expect(less).toBeDisabled();
  await user.click(more);

  expect(more).toBeDisabled();
  expect(less).toBeEnabled();
});

it("reports the choice", async () => {
  const user = userEvent.setup();
  const onBuy = vi.fn();
  render(<TicketPicker ticketPrice={4500} available={3} onBuy={onBuy} />);

  await user.click(screen.getByRole("button", { name: "One ticket more" }));
  await user.click(screen.getByRole("button", { name: "Buy" }));

  expect(onBuy).toHaveBeenCalledExactlyOnceWith({ quantity: 2, isStudent: false });
});

it("shows no button when everything is sold", () => {
  render(<TicketPicker ticketPrice={4500} available={0} onBuy={vi.fn()} />);

  expect(screen.getByText("Sold out")).toBeVisible();
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
});
```

**Line by line:**

1. **`render`** puts the component into the imitated page.
2. **`screen`** searches the whole page.
3. **`getByRole("button", { name: "Buy" })`** finds an element by its **role** and its **name**. This is how a screen reader sees it.
4. **`userEvent.setup()`** creates a person. `user.click` is asynchronous, so it needs `await`. It does everything that a real click does: move the mouse, press, focus, release.
5. **`toHaveBeenCalledExactlyOnceWith`** checks the number of calls and the parameters together.
6. **`queryByRole`** returns `null` if there is nothing. `getByRole` would throw an error.

There is no word about `useState` in these tests.

## Roles and names

Which role does an element have? Look at it live. The box shows the page as Testing Library sees it:

```tsx
// src/RoleViewer.tsx
import { useEffect, useRef, useState } from "react";
import { getRoles } from "@testing-library/dom";
import { computeAccessibleName } from "dom-accessibility-api";
import TicketPicker from "./TicketPicker";

function RoleViewer() {
  const boxRef = useRef<HTMLDivElement>(null);
  const [lines, setLines] = useState<string[]>([]);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;

    function read() {
      const roles = Object.entries(getRoles(box!)).filter(([role]) => role !== "generic");
      setLines(
        roles.flatMap(([role, elements]) =>
          elements.map((element) => {
            const name = computeAccessibleName(element);
            return name ? `getByRole("${role}", { name: "${name}" })` : `getByRole("${role}")`;
          }),
        ),
      );
    }

    read();
    const observer = new MutationObserver(read);
    observer.observe(box, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <div ref={boxRef} className="card">
        <TicketPicker ticketPrice={4500} available={3} onBuy={() => {}} />
      </div>
      <pre style={{ whiteSpace: "pre-wrap", fontSize: 13 }}>{lines.join("\n")}</pre>
    </>
  );
}

export default RoleViewer;
```

<LiveDemo name="l136-1/RoleViewer" />

You don't need the code of this viewer. In a test, `screen.logTestingPlaygroundURL()` and `logRoles(container)` give you the same information.

| HTML | Role | Where the name comes from |
| --- | --- | --- |
| `<button>` | `button` | Its text, or `aria-label` |
| `<a href>` | `link` | Its text |
| `<h1>` to `<h6>` | `heading` | Its text. `{ level: 1 }` chooses the size |
| `<input>` | `textbox` | Its `<label>` |
| `<input type="number">` | `spinbutton` | Its `<label>` |
| `<input type="checkbox">` | `checkbox` | Its `<label>` |
| `<select>` | `combobox` | Its `<label>` |
| `<li>` | `listitem` | No name |
| `role="alert"` | `alert` | No name. Use `toHaveTextContent` |

**A useful side effect:** if `getByRole` can't find your button, a screen reader can't find it either. A `<div onClick>` has no role, so the test fails. That isn't a problem of the test. It is a bug in your component.

## Which query is the right one?

Use the first one that works:

| Order | Query | For |
| --- | --- | --- |
| 1 | `getByRole` | Almost everything |
| 2 | `getByLabelText` | Form fields. Also for passwords, which have no role |
| 3 | `getByText` | Text that isn't a button or a heading |
| 4 | `getByAltText`, `getByPlaceholderText` | Images, or fields without a label |
| 5 | `getByTestId` | The last way out: `data-testid="chart"` |

And each query exists in three versions:

| Version | Nothing found | Waits? | Use it for |
| --- | --- | --- | --- |
| `getBy...` | Error | No | Something that **is** there |
| `queryBy...` | `null` | No | Something that is **not** there |
| `findBy...` | Error after 1 second | **Yes** | Something that **will be** there |

With `All`, for example `getAllByRole("listitem")`, you get a list.

## When a test can't find something

The error message shows all roles, and after them the whole page. Here is a shortened version for `getByRole("button", { name: "Order" })`:

```text
Unable to find an accessible element with the role "button" and name "Order"

Here are the accessible roles:

  button:

  Name "One ticket less":
  <button aria-label="One ticket less" disabled="" type="button" />

  Name "One ticket more":
  <button aria-label="One ticket more" type="button" />

  Name "Buy":
  <button type="button" />
```

The solution is often visible immediately: the button exists, but it has another name. With `screen.debug()`, you can print the page at any time.

## `user-event` in detail

| Code | Action |
| --- | --- |
| `await user.click(element)` | Click |
| `await user.type(input, "Anna")` | Type letter by letter |
| `await user.clear(input)` | Delete everything |
| `await user.keyboard("{Enter}")` | A key. Also `{Escape}` or `{ArrowDown}` |
| `await user.tab()` | Move to the next element |
| `await user.selectOptions(select, "Large")` | Choose from a list |
| `await user.upload(input, file)` | Choose a file |

In older code, you see `fireEvent.click(button)`. It sends only one event and ignores, for example, that the button is covered by `pointer-events: none`. Use `user-event`.

## What jsdom can't do

jsdom has no layout. Every element has the width 0, nothing scrolls, and external CSS files count only partly. So it can't answer "Is the menu under the button?" or "Does it fit on a phone?". For that you need a real browser, see Lessons 139 and 140.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `container.querySelector(".btn-primary")` | `getByRole("button", { name: ... })` |
| `await` is missing before `user.click` | The check comes before the click |
| `expect(screen.getByText("x")).not.toBeInTheDocument()` | `getBy` already throws. Use `queryBy` |
| `getByText("Total")` finds nothing in "Total: €45.00" | A text must match completely. Use `/Total/` or the whole text |
| `render` before `userEvent.setup()` causes no error, but is confusing | Call `setup` first |

## Exercises

**Exercise 1.** Which query and which version?

- a) After saving, the text "Saved" appears after half a second.
- b) A normal user must not see the button "Delete".
- c) A field with the label "Email".

**Exercise 2.** Write a test: with 10 tickets for €10 each, the total is €90.00.

**Exercise 3.** The test `getByRole("button", { name: "Close" })` fails for this component. Why? Repair the component, not the test.

```tsx
<div className="close" onClick={onClose}>
  <img src="/x.svg" />
</div>
```

## Solutions

**Exercise 1.** a) `await screen.findByText("Saved")`. b) `expect(screen.queryByRole("button", { name: "Delete" })).not.toBeInTheDocument()`. c) `getByRole("textbox", { name: "Email" })` or `getByLabelText("Email")`.

**Exercise 2.**

```tsx
it("gives a group discount", async () => {
  const user = userEvent.setup();
  render(<TicketPicker ticketPrice={1000} available={20} onBuy={vi.fn()} />);

  for (let i = 0; i < 9; i++) {
    await user.click(screen.getByRole("button", { name: "One ticket more" }));
  }

  expect(screen.getByText("Total: €90.00")).toBeVisible();
});
```

**Exercise 3.** A `<div>` is not a button. It can't be reached with the keyboard, and it has no name:

```tsx
<button type="button" className="close" aria-label="Close" onClick={onClose}>
  <img src="/x.svg" alt="" />
</button>
```
