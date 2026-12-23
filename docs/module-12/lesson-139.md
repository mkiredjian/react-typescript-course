# Lesson 139: Good tests, test first, coverage and a real browser

Module 12, Chapter 2. The goal is to write tests that help you for years, instead of tests that annoy you. This lesson also reviews Chapter 2.

## A test can be wrong in two ways

| | The code is right | The code is broken |
| --- | --- | --- |
| **Test is green** | Good | **Missed bug.** Dangerous |
| **Test is red** | **False alarm.** Expensive | Good |

Everybody thinks of missed bugs. But false alarms are what kills test projects: after the tenth one, nobody looks at red tests anymore.

## Test the behavior, not the construction

Here is a bad test for the ticket picker:

```tsx
// ❌ Knows how the component is built
it("sets the state", async () => {
  const { container } = render(<TicketPicker ticketPrice={4500} available={3} onBuy={vi.fn()} />);

  await user.click(container.querySelectorAll("button")[1]);

  expect(container.querySelector("div > p > output")!.innerHTML).toBe("2");
});
```

| Harmless change | Bad test | Test from Lesson 136 |
| --- | --- | --- |
| A new button in front of the others | Red | Green |
| `<p>` becomes `<div>` | Red | Green |
| The "+" button is called "Add" for screen readers | Green | **Red**, because the user notices it |

Ask yourself: **"If I rebuild the code and the user notices nothing, does the test stay green?"**

## Snapshots

A snapshot saves the output, and compares it the next time:

```ts
// src/ticketText.ts
import { formatMoney } from "./money";

export function createTicketText(title: string, quantity: number, total: number): string {
  return [`Concert: ${title}`, `Tickets: ${quantity}`, `Paid: ${formatMoney(total)}`].join("\n");
}
```

```ts
// src/ticketText.test.ts
import { expect, it } from "vitest";
import { createTicketText } from "./ticketText";

it("creates the text of the ticket", () => {
  expect(createTicketText("Night of Jazz", 2, 9000)).toMatchInlineSnapshot(`
    "Concert: Night of Jazz
    Tickets: 2
    Paid: €90.00"
  `);
});
```

Write only `toMatchInlineSnapshot()`, and Vitest fills in the text at the first run. If the change is wanted, press `u` in the terminal to update it.

- **Good for** short texts and small structures, as here.
- **Bad for** whole pages. If 300 lines of HTML are different, everybody presses `u` without reading. Then the test checks nothing.

## Test first

You can write the test **before** the code. This is called **TDD** (test-driven development), and it has three steps:

```text
   🔴 Red             🟢 Green              🔵 Refactor
   Write a test  →    Make it green    →    Clean up,
   that fails         in the simplest       and it must
                      way                   stay green
        ↑                                      │
        └──────────────────────────────────────┘
```

**Task:** a ticket shows the seats. `1, 2, 3, 7` should become `1–3, 7`.

**Round 1.** The simplest case:

```ts
it("shows single seats", () => {
  expect(formatSeats([4])).toBe("4");
});
```

Red, because the function doesn't exist. The simplest solution is really simple:

```ts
export function formatSeats(seats: number[]): string {
  return seats.join(", ");
}
```

**Round 2.** Now neighbors:

```ts
it("joins neighbors", () => {
  expect(formatSeats([1, 2, 3, 7])).toBe("1–3, 7");
});
```

Red: `expected '1, 2, 3, 7' to be '1–3, 7'`. Now the function needs real logic. After more rounds (wrong order, empty list), this is the result:

```ts
// src/seats.ts
export function formatSeats(seats: number[]): string {
  const groups: { first: number; last: number }[] = [];

  for (const seat of seats.toSorted((a, b) => a - b)) {
    const group = groups.at(-1);
    if (group && seat === group.last + 1) group.last = seat;
    else groups.push({ first: seat, last: seat });
  }

  return groups
    .map(({ first, last }) => (first === last ? `${first}` : `${first}–${last}`))
    .join(", ");
}
```

```ts
// src/seats.test.ts
import { expect, it } from "vitest";
import { formatSeats } from "./seats";

it.each([
  { seats: [4], text: "4" },
  { seats: [1, 2, 3, 7], text: "1–3, 7" },
  { seats: [5, 6], text: "5–6" },
  { seats: [10, 9, 2], text: "2, 9–10" },
  { seats: [], text: "" },
])("shows $seats as '$text'", ({ seats, text }) => {
  expect(formatSeats(seats)).toBe(text);
});

it("doesn't change the original list", () => {
  const seats = [3, 1, 2];
  formatSeats(seats);

  expect(seats).toEqual([3, 1, 2]);
});
```

**When is it useful?** For rules with a clear input and output, and for **bugs**: first write a test that shows the bug, then repair it. The test proves the repair, and the bug can never come back unnoticed. For a design that you are still trying out, test first is annoying. Don't force it.

## Coverage

**Coverage** shows which lines were executed by the tests:

```powershell
npm install --save-dev @vitest/coverage-v8
npx vitest run --coverage --coverage.include="src/**/*.{ts,tsx}"
```

```text
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s
-------------------|---------|----------|---------|---------|-------------------
  EventPage.tsx    |     100 |    88.23 |     100 |     100 | 50
  EventsPage.tsx   |     100 |     87.5 |     100 |     100 | 39
  TicketDemo.tsx   |       0 |        0 |       0 |       0 | 6-30
  TicketPicker.tsx |   88.88 |      100 |      80 |    87.5 | 25
```

| Column | Meaning |
| --- | --- |
| % Stmts, % Lines | Executed statements and lines |
| % Branch | Executed ways of `if`, `? :` and `??` |
| % Funcs | Functions that were called |
| Uncovered Line #s | Look here |

This is a part of the real result for our shop. The last column is the most useful one, because it shows forgotten cases:

- **`TicketPicker.tsx`, line 25:** the click on "One ticket less". We check that this button is disabled at the start, but no test ever uses it! If it added a ticket instead of removing one, everything would stay green. (Exercise 4)
- **`TicketDemo.tsx`** exists only for this website. It needs no test.

But coverage only says that a line **ran**. This test has 100% coverage for `getTotal`, and checks nothing:

```ts
it("works", () => {
  getTotal({ ticketPrice: 1000, quantity: 10, isStudent: false });
  getTotal({ ticketPrice: 1000, quantity: 1, isStudent: true });
});
```

So use coverage to find holes, not as a goal. A rule such as "at least 80%" leads to tests like this one.

## Component tests in a real browser

jsdom has no layout. For questions about size and position, Vitest can run a test in a real browser. This is called **Browser Mode**:

```powershell
npm install --save-dev @vitest/browser-playwright vitest-browser-react
npx playwright install chromium
```

```ts
// vitest.browser.config.ts
import react from "@vitejs/plugin-react";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  test: {
    include: ["src/**/*.browser.tsx"],
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      instances: [{ browser: "chromium" }],
    },
  },
});
```

```tsx
// src/TicketPicker.browser.tsx
import { expect, it, vi } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import TicketPicker from "./TicketPicker";
import "./app.css";

it("has buttons that are large enough for a finger", async () => {
  await page.viewport(320, 600);
  const screen = await render(<TicketPicker ticketPrice={4500} available={3} onBuy={vi.fn()} />);

  await screen.getByRole("button", { name: "One ticket more" }).click();

  await expect.element(screen.getByText("Total: €90.00")).toBeVisible();
  const { width, height } = screen
    .getByRole("button", { name: "One ticket more" })
    .element()
    .getBoundingClientRect();
  expect(width).toBeGreaterThanOrEqual(44);
  expect(height).toBeGreaterThanOrEqual(44);
});
```

```powershell
npx vitest run --config vitest.browser.config.ts
```

In jsdom, `width` would be 0. The way of thinking is the same as before: roles, names, clicks. `expect.element` waits until the check is true.

| | jsdom | Browser Mode |
| --- | --- | --- |
| Speed | Faster | Slower start |
| CSS, size, focus, scrolling | Imitated or missing | Real |
| Setup | Simple | Needs a browser, also on the server |

Both are good. In this course, we stay with jsdom for most tests. For a component library with menus and dialogs, choose Browser Mode.

## How many tests?

For our ticket shop, a sensible plan looks like this:

| What | Kind | Number |
| --- | --- | --- |
| Price, seats, time | Unit | One test per rule |
| Picker, favorites | Component | One per behavior |
| Pages with loading, errors, buying | Integration | The list from Lesson 138 |
| Find a concert and buy | End-to-end | 1 or 2 |

You don't need tests for what TypeScript already checks, for libraries, or for "the heading is blue".

## Exercises

**Exercise 1.** Which tests are good, and which are bad? Why?

- a) `expect(useStateSpy).toHaveBeenCalledWith(1)`
- b) `expect(screen.getByRole("alert")).toHaveTextContent("not enough tickets")`
- c) A snapshot of the whole home page
- d) `expect(container.firstChild).toHaveClass("mt-4")`

**Exercise 2 (test first).** Write tests, and then the function `isValidCode(code)`. A voucher code has 4 capital letters, a hyphen and 4 digits: `JAZZ-2026`.

**Exercise 3.** Coverage says 100%, but there is a bug in `getStatus` for 5 tickets. How is that possible?

**Exercise 4.** Close the hole that coverage has found: test the button "One ticket less".

## Solutions

**Exercise 1.** a) Bad: the user doesn't see `useState`. b) Good: the user reads this message. c) Bad: too large, nobody reads the difference. d) Bad: the class can change without a visible effect. If the space is important, use a real browser.

**Exercise 2.**

```ts
it.each(["JAZZ-2026", "ROCK-0001"])("accepts %s", (code) => {
  expect(isValidCode(code)).toBe(true);
});

it.each(["", "jazz-2026", "JAZZ2026", "JAZZ-20266", " JAZZ-2026", "JAZ1-2026"])(
  "refuses '%s'",
  (code) => {
    expect(isValidCode(code)).toBe(false);
  },
);

export function isValidCode(code: string): boolean {
  return /^[A-Z]{4}-\d{4}$/.test(code);
}
```

If you forget `^` and `$` in the pattern, the tests for `JAZZ-20266` and `" JAZZ-2026"` become red.

**Exercise 3.** The line ran with other numbers, for example 3. Coverage doesn't know that 5 is the interesting limit.

**Exercise 4.**

```tsx
it("can reduce the number again", async () => {
  const user = userEvent.setup();
  render(<TicketPicker ticketPrice={4500} available={3} onBuy={vi.fn()} />);

  await user.click(screen.getByRole("button", { name: "One ticket more" }));
  await user.click(screen.getByRole("button", { name: "One ticket less" }));

  expect(screen.getByRole("status")).toHaveTextContent("1");
});
```

## Chapter 2 review

**Key takeaways**

- Test what the user sees and does: role, name, text.
- `getBy` for now, `findBy` for later, `queryBy` for "not there".
- Replace the network, not your own code.
- A good test survives a rebuild of the code, and becomes red if the user is affected.
- For each bug: first a red test, then the repair.

**Terminology**

| Term | Meaning |
| --- | --- |
| Role | What an element is for: button, link, heading |
| Accessible name | What a screen reader calls it |
| Integration test | Several parts together |
| `act` | Finish all updates of React first |
| Coverage | Which lines were executed |
| TDD | Write the test before the code |

**Knowledge assessment**

1. `getByRole("button", { name: "Save" })` finds nothing, but you see the button. Give two possible reasons.
2. When do you need `renderHook`?
3. Why does each test get a new `QueryClient`?
4. What belongs into `waitFor`, and what doesn't?
5. Why is a test that has never been red suspicious?

::: details Show the answers
1. It is a `<div>` with `onClick`, or its accessible name is different, for example because of `aria-label`. It could also appear later: then you need `findBy`.
2. If a hook has its own complicated rules, or is used in many places.
3. The cache would keep the data of the test before.
4. Checks belong into it. Actions such as clicks don't, because `waitFor` repeats everything.
5. Maybe it can't become red at all, because it checks nothing. Break the code once to be sure.
:::
