# Lesson 134: Why we test, and the first unit tests

Module 12, Chapter 1. The goal is to know what a test is good for, and to write tests that find real mistakes.

## What problem do tests solve?

You change one line in the price calculation. Does everything else still work? Without tests, you have two choices: click through the whole app again, or hope.

A **test** is a small program that uses your code and checks the result. You write it once, and it checks your code thousands of times.

You know this from Java. The idea is the same, only the tools are different:

| Java | In this course | Purpose |
| --- | --- | --- |
| JUnit | **Vitest** | Runs tests and compares results |
| Mockito | `vi.fn()` of Vitest | Replaces something that is slow or dangerous |
| WireMock | **MSW** | Pretends to be the server |
| Selenium | **Playwright** | Controls a real browser |
| | **Testing Library** | Uses a component like a person |

You have already written some tests in the projects. Now you learn the tools properly.

## Three kinds of tests

```text
             ▲   slower, closer to reality
   ┌─────────┴─────────┐
   │ End-to-end tests  │  a real browser and a real server     a few
   ├───────────────────┤
   │ Integration tests │  several components together          many
   ├───────────────────┤
   │ Unit tests        │  one function or one component        many
   └─────────┬─────────┘
             ▼   faster, easier to understand
```

| Kind | Finds | Doesn't find |
| --- | --- | --- |
| Unit | A wrong calculation | A button that isn't connected |
| Integration | A wrong connection between parts | A wrong server address |
| End-to-end | Everything a user would notice | The exact line of the mistake |

Rule of thumb: rules and calculations get unit tests. Screens get integration tests. The two or three ways that earn money get end-to-end tests.

## The app of this module

In this module, we test a small ticket shop for concerts. It begins with the rules for the price:

1. Students pay 20% less.
2. From 10 tickets, everybody pays 10% less.
3. Nobody gets both discounts. The better one counts.

```ts
// src/price.ts
export type Order = {
  ticketPrice: number; // in cents
  quantity: number;
  isStudent: boolean;
};

export function getTotal({ ticketPrice, quantity, isStudent }: Order): number {
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new RangeError("The quantity must be a whole number from 1");
  }
  const discount = isStudent ? 20 : quantity >= 10 ? 10 : 0;
  return Math.round((ticketPrice * quantity * (100 - discount)) / 100);
}
```

All amounts are in **cents**. So `4550` means €45.50, and there are no surprises like `0.1 + 0.2 = 0.30000000000000004`.

## Set up Vitest

```powershell
npm install --save-dev vitest
```

Add two scripts to `package.json`:

```json
"scripts": {
  "test": "vitest",
  "test:run": "vitest run"
}
```

| Command | What it does |
| --- | --- |
| `npm test` | Stays open. After each change, it runs the tests that are affected. |
| `npm run test:run` | Runs everything once, and then stops. For automatic checks. |

Vitest finds every file that ends in `.test.ts` or `.test.tsx`. Put the test **next to** the file that it tests, not in a distant folder as in a Maven project.

## The first test

```ts
// src/price.test.ts
import { describe, expect, it } from "vitest";
import { getTotal } from "./price";

describe("getTotal", () => {
  it("multiplies the price by the quantity", () => {
    const order = { ticketPrice: 4500, quantity: 2, isStudent: false };

    const total = getTotal(order);

    expect(total).toBe(9000);
  });

  it("gives students 20% off", () => {
    expect(getTotal({ ticketPrice: 4500, quantity: 1, isStudent: true })).toBe(3600);
  });

  it("gives no group discount for 9 tickets", () => {
    expect(getTotal({ ticketPrice: 1000, quantity: 9, isStudent: false })).toBe(9000);
  });

  it("gives 10% off from 10 tickets", () => {
    expect(getTotal({ ticketPrice: 1000, quantity: 10, isStudent: false })).toBe(9000);
  });

  it("uses only the better discount", () => {
    expect(getTotal({ ticketPrice: 1000, quantity: 10, isStudent: true })).toBe(8000);
  });

  it("rounds to whole cents", () => {
    expect(getTotal({ ticketPrice: 999, quantity: 1, isStudent: true })).toBe(799);
  });

  it("refuses an impossible quantity", () => {
    expect(() => getTotal({ ticketPrice: 1000, quantity: 0, isStudent: false })).toThrow(
      RangeError,
    );
  });
});
```

**Line by line:**

1. **`describe`** groups the tests of one thing. In JUnit, the class does this.
2. **`it`** is one test. Read it as a sentence: "it gives students 20% off". The name should tell a colleague what is broken, without looking at the code.
3. **The three blocks** of the first test are always the same: prepare, do, check. In English they are called **Arrange, Act, Assert**. In a short test, one line is enough.
4. **`expect(total).toBe(9000)`** compares. The real value stands in `expect`, the wanted value in `toBe`. This is the opposite order of `assertEquals(expected, actual)`.
5. **`expect(() => ...)`** needs a function for errors. Otherwise the error would happen **before** `expect` could catch it.

Result:

```text
 Test Files  1 passed (1)
      Tests  7 passed (7)
```

## When a test fails

Write `quantity > 10` instead of `quantity >= 10`. Vitest shows this:

```text
 FAIL  src/price.test.ts > getTotal > gives 10% off from 10 tickets
AssertionError: expected 10000 to be 9000 // Object.is equality

- Expected
+ Received

- 9000
+ 10000

 ❯ src/price.test.ts:22:77
```

Read it in this order:

1. **Which rule is broken?** The name says it: "gives 10% off from 10 tickets".
2. **What is different?** `-` is expected, `+` is what came out.
3. **Where?** `src/price.test.ts` with the line number.

## Which tests find which mistake?

Choose a mistake and see which tests become red. These are the same checks as above, and they run in your browser:

```tsx
// src/TestLab.tsx
import { useState } from "react";
import { getTotal } from "./price";
import type { Order } from "./price";

const versions: Record<string, (order: Order) => number> = {
  "Correct code": getTotal,
  "> instead of >=": ({ ticketPrice, quantity, isStudent }) =>
    Math.round((ticketPrice * quantity * (isStudent ? 80 : quantity > 10 ? 90 : 100)) / 100),
  "Both discounts are added": ({ ticketPrice, quantity, isStudent }) =>
    Math.round(
      (ticketPrice * quantity * (100 - (isStudent ? 20 : 0) - (quantity >= 10 ? 10 : 0))) / 100,
    ),
  "Rounding is forgotten": ({ ticketPrice, quantity, isStudent }) =>
    (ticketPrice * quantity * (isStudent ? 80 : quantity >= 10 ? 90 : 100)) / 100,
};

const checks: { name: string; order: Order; expected: number }[] = [
  {
    name: "multiplies the price by the quantity",
    order: { ticketPrice: 4500, quantity: 2, isStudent: false },
    expected: 9000,
  },
  {
    name: "gives students 20% off",
    order: { ticketPrice: 4500, quantity: 1, isStudent: true },
    expected: 3600,
  },
  {
    name: "gives no group discount for 9 tickets",
    order: { ticketPrice: 1000, quantity: 9, isStudent: false },
    expected: 9000,
  },
  {
    name: "gives 10% off from 10 tickets",
    order: { ticketPrice: 1000, quantity: 10, isStudent: false },
    expected: 9000,
  },
  {
    name: "uses only the better discount",
    order: { ticketPrice: 1000, quantity: 10, isStudent: true },
    expected: 8000,
  },
  {
    name: "rounds to whole cents",
    order: { ticketPrice: 999, quantity: 1, isStudent: true },
    expected: 799,
  },
];

function TestLab() {
  const [version, setVersion] = useState("Correct code");
  const calculate = versions[version];

  return (
    <>
      <label>
        Version of the code:{" "}
        <select value={version} onChange={(event) => setVersion(event.target.value)}>
          {Object.keys(versions).map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </label>
      <ul style={{ listStyle: "none", padding: 0 }}>
        {checks.map(({ name, order, expected }) => {
          const received = calculate(order);
          return (
            <li key={name}>
              {received === expected
                ? `✅ ${name}`
                : `❌ ${name}: expected ${expected}, received ${received}`}
            </li>
          );
        })}
      </ul>
    </>
  );
}

export default TestLab;
```

<LiveDemo name="l134-1/TestLab" />

Each mistake is found by exactly **one** test. If you had only the first two tests, all three mistakes would go online, and the result would still be green.

So don't ask "How many tests do I need?". Ask: **"Which mistake could happen here, and which test would find it?"** Good places to look:

- **Limits:** 9 and 10, 0 and 1, the first and the last.
- **Combinations:** a student who buys 10 tickets.
- **Empty things:** an empty list, an empty text.
- **Things that must not work:** 0 tickets, a wrong date.

## The most important matchers

A **matcher** is the function after `expect`.

| Matcher | Checks |
| --- | --- |
| `toBe(5)` | The same value, or the **same** object (`Object.is`) |
| `toEqual({ a: 1 })` | The same content. For objects and arrays |
| `toStrictEqual({ a: 1 })` | Like `toEqual`, but `{ a: 1, b: undefined }` is different |
| `toMatchObject({ a: 1 })` | Contains at least these properties |
| `toHaveLength(3)` | The number of elements |
| `toContain("x")` | An element of an array, or a part of a text |
| `toBeCloseTo(0.3)` | Decimal numbers, with a small tolerance |
| `toBeNull()`, `toBeUndefined()` | Exactly this |
| `toThrow("text")` | The function throws an error |
| `.not.toBe(5)` | The opposite of any matcher |

`toBe` with an object is the most common mistake. In Java, it is the difference between `==` and `equals`:

```ts
expect({ a: 1 }).toBe({ a: 1 });    // ❌ fails: two different objects
expect({ a: 1 }).toEqual({ a: 1 }); // ✅ the same content
```

## Common mistakes

| Mistake | Better |
| --- | --- |
| `it("works")` | Say what should happen: `it("gives students 20% off")` |
| The test calculates the result with the same formula | Write the finished number: `toBe(3600)` |
| Ten checks in one test | One rule per test. Then the name tells you what is broken |
| The tests depend on each other | Each test prepares its own data |
| A test that has never been red | Break the code for a moment. Does the test notice it? |

The second one is important. If the formula in the test is copied from the code, both are wrong in the same way, and the test is green.

## Exercises

**Exercise 1.** Which matcher do you use?

- a) A function returns the list `["A1", "A2"]`.
- b) `0.1 + 0.2` should be 0.3.
- c) A function returns the same object if nothing has changed.

**Exercise 2.** Write tests for this function. Which mistakes could happen?

```ts
// src/status.ts
export function getStatus(available: number): string {
  if (available === 0) return "Sold out";
  if (available <= 5) return "Only a few left";
  return "Available";
}
```

**Exercise 3.** This test is always green, even if `getTotal` doesn't throw anything. Why?

```ts
it("refuses 0 tickets", () => {
  try {
    getTotal({ ticketPrice: 1000, quantity: 0, isStudent: false });
  } catch (error) {
    expect(error).toBeInstanceOf(RangeError);
  }
});
```

## Solutions

**Exercise 1.** a) `toEqual`. b) `toBeCloseTo(0.3)`. c) `toBe`.

**Exercise 2.** The limits are 0, 1, 5 and 6:

```ts
// src/status.test.ts
import { expect, it } from "vitest";
import { getStatus } from "./status";

it("says when the concert is sold out", () => {
  expect(getStatus(0)).toBe("Sold out");
});

it("warns when there are 1 to 5 tickets", () => {
  expect(getStatus(1)).toBe("Only a few left");
  expect(getStatus(5)).toBe("Only a few left");
});

it("is available from 6 tickets", () => {
  expect(getStatus(6)).toBe("Available");
});
```

**Exercise 3.** Without an error, the `catch` block never runs, so nothing is checked. A test without a failed check is green. Use `expect(() => ...).toThrow(RangeError)`.
