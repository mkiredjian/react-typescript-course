# Lesson 145: Bug hunt, repair a broken app

Module 12, Chapter 4. The goal is to use everything from this module: you get an app with five bugs, and reports from its users.

## The app

Three friends share the costs of an evening. The app calculates who owes money and who gets money. A colleague has written it, and he is on vacation now.

<LiveDemo name="l145-1/BrokenApp" />

::: warning
This version is broken **on purpose**. Don't copy its code.
:::

## The reports

| # | User | Report |
| --- | --- | --- |
| 1 | Anna | "I typed 12,50 as I always do. Now it says NaN everywhere!" |
| 2 | Ben | "Why should I pay 8.566666666666666 euros?" |
| 3 | Carla | "I tried *Largest first*. I switched it off again, but the order didn't come back." |
| 4 | Anna | "I wrote a note for the pizza and one for the taxi. Then I deleted the pizza. Now the note of the pizza stands at the taxi!" |
| 5 | Ben | "I deleted the taxi by mistake, added the drinks, and then clicked *Undo*. The taxi is back, but the drinks are gone." |

**Your task, before you read on:**

1. Reproduce each bug in the app above.
2. Guess the reason. Write it down.
3. Only then look at the code.

## The broken code

```ts
// src/broken/bill.ts
export type Expense = { id: number; title: string; amount: number; paidBy: string };

export const people = ["Anna", "Ben", "Carla"];

export function parseAmount(text: string): number {
  return Number(text);
}

export function getBalance(expenses: Expense[], person: string): number {
  const total = expenses.reduce((sum, expense) => sum + expense.amount, 0);
  const paid = expenses
    .filter((expense) => expense.paidBy === person)
    .reduce((sum, expense) => sum + expense.amount, 0);
  return paid - total / people.length;
}

export function sortByAmount(expenses: Expense[]): Expense[] {
  return expenses.sort((a, b) => b.amount - a.amount);
}
```

```tsx
// src/BrokenApp.tsx
import { useState } from "react";
import type { SubmitEvent } from "react";
import { getBalance, parseAmount, people, sortByAmount } from "./broken/bill";
import type { Expense } from "./broken/bill";

const start: Expense[] = [
  { id: 1, title: "Pizza", amount: 30.1, paidBy: "Anna" },
  { id: 2, title: "Taxi", amount: 20.2, paidBy: "Ben" },
  { id: 3, title: "Cinema", amount: 36, paidBy: "Carla" },
];

function BrokenApp() {
  const [expenses, setExpenses] = useState(() => [...start]);
  const [isSorted, setIsSorted] = useState(false);
  const [backup, setBackup] = useState<Expense[] | null>(null);
  const visible = isSorted ? sortByAmount(expenses) : expenses;

  function handleAdd(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const expense = {
      id: Date.now(),
      title: String(data.get("title")),
      amount: parseAmount(String(data.get("amount"))),
      paidBy: String(data.get("paidBy")),
    };
    setExpenses([...expenses, expense]);
    event.currentTarget.reset();
  }

  function handleDelete(id: number) {
    setBackup(expenses);
    setExpenses(expenses.filter((expense) => expense.id !== id));
  }

  function handleUndo() {
    if (backup) setExpenses(backup);
    setBackup(null);
  }

  return (
    <>
      <label>
        <input
          type="checkbox"
          checked={isSorted}
          onChange={(event) => setIsSorted(event.target.checked)}
        />{" "}
        Largest first
      </label>
      <ul style={{ paddingLeft: 0, listStyle: "none" }}>
        {visible.map((expense, index) => (
          <li key={index}>
            {expense.title}: €{expense.amount} ({expense.paidBy}){" "}
            <input aria-label={`Note for ${expense.title}`} placeholder="Note" size={12} />
            <button type="button" onClick={() => handleDelete(expense.id)}>
              Delete {expense.title}
            </button>
          </li>
        ))}
      </ul>
      {backup && (
        <button type="button" onClick={handleUndo}>
          Undo
        </button>
      )}
      <form onSubmit={handleAdd}>
        <input name="title" aria-label="What?" placeholder="What?" required size={12} />
        <input name="amount" aria-label="Amount" placeholder="Amount" required size={8} />
        <select name="paidBy" aria-label="Who paid?">
          {people.map((person) => (
            <option key={person}>{person}</option>
          ))}
        </select>
        <button>Add</button>
      </form>
      <h4>Result</h4>
      {people.map((person) => {
        const balance = getBalance(expenses, person);
        return (
          <p key={person}>
            {person} {balance < 0 ? `owes €${-balance}` : `gets €${balance}`}
          </p>
        );
      })}
    </>
  );
}

export default BrokenApp;
```

Note one thing: TypeScript reports **no error**, and the app works well in a short demonstration. Such bugs are normal in real projects.

## How to proceed

For each bug, we do the same four steps:

```text
Reproduce  →  Write a test that is red  →  Repair  →  The test is green
```

Don't repair first. Without a red test, you don't know if your test finds the bug at all.

## Bug 1 and 2: money and commas

**The cause of bug 1:** `Number("12,50")` is `NaN` ("not a number"). And `NaN` infects everything: `100 + NaN` is `NaN`. The function returns `number`, so TypeScript is satisfied. An impossible value was accepted at the entrance, and the damage appeared far away.

**The cause of bug 2:** the app divides euros with decimal places. 86.3 divided by 3 is never exact.

It would be easy to write `toFixed(2)`. But then three people pay €28.77, and together that is €86.31. One cent too much! So we calculate in whole **cents**, and somebody has to take the rest.

First, the tests:

```ts
// src/bill.test.ts
import { describe, expect, it } from "vitest";
import { getBalances, parseAmount, restore, sortByAmount, splitEqually } from "./bill";
import type { Expense } from "./bill";

const pizza: Expense = { id: 1, title: "Pizza", amount: 3010, paidBy: "Anna" };
const taxi: Expense = { id: 2, title: "Taxi", amount: 2020, paidBy: "Ben" };
const cinema: Expense = { id: 3, title: "Cinema", amount: 3600, paidBy: "Carla" };

describe("parseAmount", () => {
  it.each([
    ["12.50", 1250],
    ["12,50", 1250],
    [" 7 ", 700],
    ["19.99", 1999],
    ["0,5", 50],
  ])("understands '%s'", (text, cents) => {
    expect(parseAmount(text)).toBe(cents);
  });

  it.each(["", "abc", "-5", "0", "1.234", "1,000.50", "1e3"])("refuses '%s'", (text) => {
    expect(parseAmount(text)).toBeNull();
  });
});

describe("sharing", () => {
  it("never loses a cent", () => {
    expect(splitEqually(100, 3)).toEqual([34, 33, 33]);
    expect(splitEqually(8630, 3)).toEqual([2877, 2877, 2876]);
  });

  it("calculates who owes and who gets", () => {
    expect(getBalances([pizza, taxi, cinema])).toEqual([
      { person: "Anna", balance: 133 },
      { person: "Ben", balance: -857 },
      { person: "Carla", balance: 724 },
    ]);
  });

  it("always adds up to zero", () => {
    const balances = getBalances([{ ...pizza, amount: 1 }, { ...taxi, amount: 1999 }]);
    expect(balances.reduce((sum, { balance }) => sum + balance, 0)).toBe(0);
  });
});

describe("list", () => {
  it("doesn't change the original order", () => {
    const expenses = [taxi, cinema];

    expect(sortByAmount(expenses)).toEqual([cinema, taxi]);
    expect(expenses).toEqual([taxi, cinema]);
  });

  it("brings back a deleted expense and keeps new ones", () => {
    expect(restore([pizza, cinema], { expense: taxi, index: 1 })).toEqual([pizza, taxi, cinema]);
    expect(restore([], { expense: taxi, index: 5 })).toEqual([taxi]);
  });
});
```

"Always adds up to zero" is an interesting kind of test. It doesn't check one number, but a **rule** that must be true for all numbers. If somebody gets a euro, somebody else must owe it.

And the repair:

```ts
// src/bill.ts
export type Expense = {
  id: number;
  title: string;
  amount: number; // in cents
  paidBy: string;
};

export const people = ["Anna", "Ben", "Carla"];

/** Returns cents, or null if the text isn't an amount. */
export function parseAmount(text: string): number | null {
  const clean = text.trim().replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) return null;
  const cents = Math.round(Number(clean) * 100);
  return cents > 0 ? cents : null;
}

/** The first people pay one cent more if the total can't be divided. */
export function splitEqually(total: number, count: number): number[] {
  const share = Math.floor(total / count);
  const rest = total - share * count;
  return Array.from({ length: count }, (_, index) => share + (index < rest ? 1 : 0));
}

const sum = (expenses: Expense[]) => expenses.reduce((total, { amount }) => total + amount, 0);

export function getBalances(expenses: Expense[]) {
  const shares = splitEqually(sum(expenses), people.length);
  return people.map((person, index) => ({
    person,
    balance: sum(expenses.filter(({ paidBy }) => paidBy === person)) - shares[index],
  }));
}

export function sortByAmount(expenses: Expense[]): Expense[] {
  return expenses.toSorted((a, b) => b.amount - a.amount);
}

export type Deleted = { expense: Expense; index: number };

export function restore(expenses: Expense[], { expense, index }: Deleted): Expense[] {
  return expenses.toSpliced(index, 0, expense);
}

const formatter = new Intl.NumberFormat("en-US", { style: "currency", currency: "EUR" });
export const formatMoney = (cents: number) => formatter.format(cents / 100);
```

`parseAmount` now returns `number | null`. This is the real improvement: TypeScript **forces** every caller to think about wrong input. Bug 1 can't happen again.

## Bug 3: the order

**The cause:** `sort` changes the array itself. The array is the state! After "Largest first", the original order doesn't exist anymore. `toSorted` returns a new array (Lesson 22).

How do you find it? The value is wrong **after** you switch something off. So something was changed that shouldn't have been. In the React DevTools, you see the state `expenses` in a new order, although `setExpenses` was never called.

## Bug 4: the note

**The cause:** `key={index}`. After deleting the pizza, the taxi has the index 0. React thinks: "Number 0 is still there, only its text is new." So it keeps the input field of number 0, with the note of the pizza.

**The repair:** `key={expense.id}`.

## Bug 5: Undo

**The cause:** the backup is a picture of the whole list. Everything that happened afterwards is lost when it is restored. We keep only what is necessary: the deleted expense and its place.

## The repaired app

```tsx
// src/App.tsx
import { useState } from "react";
import type { SubmitEvent } from "react";
import { formatMoney, getBalances, parseAmount, people, restore, sortByAmount } from "./bill";
import type { Deleted, Expense } from "./bill";

const start: Expense[] = [
  { id: 1, title: "Pizza", amount: 3010, paidBy: "Anna" },
  { id: 2, title: "Taxi", amount: 2020, paidBy: "Ben" },
  { id: 3, title: "Cinema", amount: 3600, paidBy: "Carla" },
];

function App() {
  const [expenses, setExpenses] = useState(start);
  const [isSorted, setIsSorted] = useState(false);
  const [deleted, setDeleted] = useState<Deleted | null>(null);
  const [error, setError] = useState("");
  const visible = isSorted ? sortByAmount(expenses) : expenses;

  function handleAdd(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const amount = parseAmount(String(data.get("amount")));
    if (amount === null) {
      setError("Please enter an amount like 12.50");
      return;
    }
    const expense = {
      id: Date.now(),
      title: String(data.get("title")),
      amount,
      paidBy: String(data.get("paidBy")),
    };
    setExpenses((current) => [...current, expense]);
    setError("");
    form.reset();
  }

  function handleDelete(expense: Expense) {
    setDeleted({ expense, index: expenses.indexOf(expense) });
    setExpenses((current) => current.filter(({ id }) => id !== expense.id));
  }

  function handleUndo() {
    if (deleted) setExpenses((current) => restore(current, deleted));
    setDeleted(null);
  }

  return (
    <>
      <label>
        <input
          type="checkbox"
          checked={isSorted}
          onChange={(event) => setIsSorted(event.target.checked)}
        />{" "}
        Largest first
      </label>
      <ul style={{ paddingLeft: 0, listStyle: "none" }}>
        {visible.map((expense) => (
          <li key={expense.id}>
            {expense.title}: {formatMoney(expense.amount)} ({expense.paidBy}){" "}
            <input aria-label={`Note for ${expense.title}`} placeholder="Note" size={12} />
            <button type="button" onClick={() => handleDelete(expense)}>
              Delete {expense.title}
            </button>
          </li>
        ))}
      </ul>
      {deleted && (
        <button type="button" onClick={handleUndo}>
          Undo
        </button>
      )}
      <form onSubmit={handleAdd}>
        <input name="title" aria-label="What?" placeholder="What?" required size={12} />
        <input
          name="amount"
          aria-label="Amount"
          aria-invalid={error !== ""}
          placeholder="Amount"
          inputMode="decimal"
          required
          size={8}
        />
        <select name="paidBy" aria-label="Who paid?">
          {people.map((person) => (
            <option key={person}>{person}</option>
          ))}
        </select>
        <button>Add</button>
        {error && <p role="alert">{error}</p>}
      </form>
      <h4>Result</h4>
      {getBalances(expenses).map(({ person, balance }) => (
        <p key={person}>
          {person} {balance < 0 ? "owes" : "gets"} {formatMoney(Math.abs(balance))}
        </p>
      ))}
    </>
  );
}

export default App;
```

<LiveDemo name="l145-2/App" />

Repeat the five reports here. All of them are repaired.

## Tests for the screen

The rules are tested. But bug 4 was not in a rule. It was in the connection between list and input. So each report also gets a test that does exactly what the user did:

```tsx
// src/App.test.tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import App from "./App";

function open() {
  const user = userEvent.setup();
  render(<App />);
  const add = async (title: string, amount: string) => {
    await user.type(screen.getByRole("textbox", { name: "What?" }), title);
    await user.type(screen.getByRole("textbox", { name: "Amount" }), amount);
    await user.click(screen.getByRole("button", { name: "Add" }));
  };
  const titles = () =>
    screen.getAllByRole("listitem").map((item) => item.textContent?.split(":")[0]);
  return { user, add, titles };
}

it("report 1: accepts a comma", async () => {
  const { add } = open();
  await add("Drinks", "12,50");

  expect(screen.getByText(/Drinks: €12.50/)).toBeVisible();
  expect(screen.queryByText(/NaN/)).not.toBeInTheDocument();
});

it("report 1: explains a wrong amount and keeps the input", async () => {
  const { add } = open();
  await add("Drinks", "twelve");

  expect(screen.getByRole("alert")).toHaveTextContent("12.50");
  expect(screen.getByRole("textbox", { name: "What?" })).toHaveValue("Drinks");
});

it("report 2: shows whole cents", () => {
  open();

  expect(screen.getByText("Ben owes €8.57")).toBeVisible();
});

it("report 3: the old order comes back", async () => {
  const { user, titles } = open();
  const checkbox = screen.getByRole("checkbox", { name: "Largest first" });

  await user.click(checkbox);
  expect(titles()).toEqual(["Cinema", "Pizza", "Taxi"]);
  await user.click(checkbox);

  expect(titles()).toEqual(["Pizza", "Taxi", "Cinema"]);
});

it("report 4: a note stays with its expense", async () => {
  const { user } = open();
  await user.type(screen.getByRole("textbox", { name: "Note for Pizza" }), "with cheese");
  await user.type(screen.getByRole("textbox", { name: "Note for Taxi" }), "at night");

  await user.click(screen.getByRole("button", { name: "Delete Pizza" }));

  expect(screen.getByRole("textbox", { name: "Note for Taxi" })).toHaveValue("at night");
});

it("report 5: undo keeps what was added later", async () => {
  const { user, add, titles } = open();
  await user.click(screen.getByRole("button", { name: "Delete Taxi" }));
  await add("Drinks", "9");

  await user.click(screen.getByRole("button", { name: "Undo" }));

  expect(titles()).toEqual(["Pizza", "Taxi", "Cinema", "Drinks"]);
});
```

If you run these tests with the **broken** app, this is the result:

```text
   × report 1: accepts a comma
   × report 1: explains a wrong amount and keeps the input
   × report 2: shows whole cents
   × report 3: the old order comes back
   × report 4: a note stays with its expense
   × report 5: undo keeps what was added later

      Tests  6 failed (6)
```

All six are red. With the repaired app, all are green. That is the proof.

The name of each test contains the number of the report. In a company, this is the number of the ticket, for example `PROJ-1234`. In two years, somebody will ask "Why is this so complicated?", and the test answers.

## What did we learn from it?

| Bug | Deeper reason | What prevents it |
| --- | --- | --- |
| 1 | Input was believed | `number \| null`, or Zod |
| 2 | Decimal numbers for money | Cents |
| 3 | State was changed | `toSorted`, never `sort` |
| 4 | An index as a key | A real id. Oxlint has a rule: `react/no-array-index-key` |
| 5 | Too much was saved | Save the change, not everything |

After repairing a bug, professionals ask a last question: **"Where else could the same mistake be?"** Search the project for `.sort(` and `key={index}`. You will usually find something.

## Improvements

1. **Easy:** ask before deleting, or let several deletions be undone one after the other.
2. **Medium:** the notes are lost when a deleted expense comes back. Why? Repair it, with a test first.
3. **Medium:** who has to pay how much **to whom**? Write tests before the code.
4. **Difficult:** write a Playwright test for the whole evening.

::: details Hint for improvement 2
The note lives only in the input field. If the line is removed, the field is gone, and its content too. A note that must survive belongs into the state: `Expense` needs a field `note`.
:::

## Chapter 4 review

**Key takeaways**

- TypeScript messages: the last line is the reason. "Possibly undefined" is a question for you.
- A linter finds suspicious code, and Prettier ends the discussion about the format.
- First find the place (network, state, props, screen), and only then the line.
- Reproduce, red test, repair, green test. And then: where else?

**Terminology**

| Term | Meaning |
| --- | --- |
| Linter | Finds suspicious code without running it |
| Formatter | Writes code in one style |
| Logpoint | Writes to the console without stopping |
| Regression | Something that worked before is broken again |
| Regression test | A test that prevents this |

**Knowledge assessment**

1. Why was TypeScript satisfied with `Number("12,50")`?
2. You repair a bug, and then you write a test. It is green. What is missing?
3. A list shows the wrong price only for one product. Which kind of breakpoint do you use?
4. What does `typeAware` add to Oxlint?
5. A page is empty. How do you find out in one minute if the server or React is guilty?

::: details Show the answers
1. `NaN` has the type `number`.
2. You don't know if the test finds the bug. Take the repair out for a moment. The test must become red.
3. A conditional breakpoint.
4. Rules that need the types, such as `no-floating-promises` for a forgotten `await`.
5. Look at the Network tab: is the answer complete? Then look at the console and at the props in the React DevTools.
:::

## Module 12 is complete

You can test everything from a single function to a whole purchase, and you have a method for the bugs that remain. In Module 13, you learn how to protect an app against attacks, and what makes code good.
