# Lesson 135: Many cases, time, and replaced functions

Module 12, Chapter 1. The goal is to test code that waits, that depends on the clock, or that sends an email. This lesson also reviews Chapter 1.

## Many cases in one table: `it.each`

Six tests that differ only in their numbers are hard to read. A table is better:

```ts
// src/status.ts
export function getStatus(available: number): string {
  if (available === 0) return "Sold out";
  if (available <= 5) return "Only a few left";
  return "Available";
}
```

```ts
// src/status.test.ts
import { expect, it } from "vitest";
import { getStatus } from "./status";

it.each([
  { available: 0, status: "Sold out" },
  { available: 1, status: "Only a few left" },
  { available: 5, status: "Only a few left" },
  { available: 6, status: "Available" },
])("shows '$status' for $available tickets", ({ available, status }) => {
  expect(getStatus(available)).toBe(status);
});
```

Each line becomes a test of its own, and `$available` puts the value into the name. In JUnit, this is `@ParameterizedTest`.

## Asynchronous code

If the test function is `async`, Vitest waits until it is finished:

```ts
it("loads the concert", async () => {
  const concert = await loadConcert("1");

  expect(concert.title).toBe("Night of Jazz");
});

it("reports an unknown concert", async () => {
  await expect(loadConcert("99")).rejects.toThrow("not found");
});
```

For a promise that **fails**, use `await expect(promise).rejects`. Note the `await` at the beginning. Without it, the test could be finished before the check has happened.

## Functions that must not really run

After a purchase, the shop sends an email. A test must not do that. So the function gets the mail sender **as a parameter**:

```ts
// src/confirmation.ts
export type SendMail = (to: string, text: string) => Promise<void>;

export async function confirmOrder(
  order: { email: string; orderNumber: string },
  sendMail: SendMail,
): Promise<"sent" | "failed"> {
  const text = `Thank you! Your order number is ${order.orderNumber}.`;

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      await sendMail(order.email, text);
      return "sent";
    } catch {
      // Try again once
    }
  }
  return "failed";
}
```

This is **dependency injection**, as in Spring, only without a framework: whoever calls the function decides what is used.

In the test, we give it a **mock**. A mock is a function that does nothing, but remembers how it was called:

```ts
// src/confirmation.test.ts
import { expect, it, vi } from "vitest";
import { confirmOrder } from "./confirmation";
import type { SendMail } from "./confirmation";

const order = { email: "anna@mail.com", orderNumber: "1001" };

it("sends the order number to the customer", async () => {
  const sendMail = vi.fn<SendMail>().mockResolvedValue(undefined);

  expect(await confirmOrder(order, sendMail)).toBe("sent");
  expect(sendMail).toHaveBeenCalledTimes(1);
  expect(sendMail).toHaveBeenCalledWith("anna@mail.com", expect.stringContaining("1001"));
});

it("tries a second time after an error", async () => {
  const sendMail = vi
    .fn<SendMail>()
    .mockRejectedValueOnce(new Error("Mail server is busy"))
    .mockResolvedValueOnce(undefined);

  expect(await confirmOrder(order, sendMail)).toBe("sent");
  expect(sendMail).toHaveBeenCalledTimes(2);
});

it("gives up after two errors", async () => {
  const sendMail = vi.fn<SendMail>().mockRejectedValue(new Error("Mail server is down"));

  expect(await confirmOrder(order, sendMail)).toBe("failed");
  expect(sendMail).toHaveBeenCalledTimes(2);
});
```

**Line by line:**

1. **`vi.fn<SendMail>()`** creates the mock. With the type, TypeScript checks that it fits.
2. **`mockResolvedValue`** returns a promise that succeeds, and **`mockRejectedValue`** one that fails. With `Once`, this counts for one call only.
3. **`toHaveBeenCalledWith`** checks the parameters. `expect.stringContaining("1001")` accepts every text with the number in it. So the test doesn't break if somebody changes "Thank you!".

| Mockito | Vitest |
| --- | --- |
| `mock(MailSender.class)` | `vi.fn()` |
| `when(...).thenReturn(5)` | `mockReturnValue(5)` |
| `thenThrow(...)` | `mockRejectedValue(error)` for promises |
| `verify(mail).send(...)` | `expect(sendMail).toHaveBeenCalledWith(...)` |
| `verify(mail, never())` | `expect(sendMail).not.toHaveBeenCalled()` |
| `spy(object)` | `vi.spyOn(object, "method")` |

## Replacing existing functions: `vi.spyOn`

Sometimes the function isn't a parameter, but part of an object such as `localStorage` or `console`. `vi.spyOn` puts a mock in its place:

```ts
// src/lastSearch.ts
export function saveLastSearch(text: string) {
  try {
    localStorage.setItem("last-search", text);
  } catch {
    console.warn("The last search could not be saved");
  }
}
```

```ts
// src/lastSearch.test.ts
// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { saveLastSearch } from "./lastSearch";

afterEach(() => vi.restoreAllMocks());

it("saves the text", () => {
  saveLastSearch("jazz");

  expect(localStorage.getItem("last-search")).toBe("jazz");
});

it("only warns if the storage is full", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new DOMException("Full", "QuotaExceededError");
  });

  expect(() => saveLastSearch("jazz")).not.toThrow();
  expect(warn).toHaveBeenCalledTimes(1);
});
```

`vi.restoreAllMocks()` puts the real functions back. Without it, `localStorage` would stay broken for the following tests. In the next lesson, a setting does this for you.

There is also **`vi.mock("./file")`**, which replaces a whole module. Use it only if there is no other way. The test then knows how your files are organized, and it breaks when you move a function. A parameter is almost always simpler.

## Time

Tickets are reserved for 10 minutes. No test should wait that long:

```ts
// src/reservation.ts
export const HOLD_MINUTES = 10;

/** Calls onExpired after 10 minutes. The returned function stops the waiting. */
export function holdTickets(onExpired: () => void): () => void {
  const timer = setTimeout(onExpired, HOLD_MINUTES * 60_000);
  return () => clearTimeout(timer);
}

export function getGreeting(now = new Date()): string {
  return now.getHours() < 18 ? "Good day" : "Good evening";
}
```

```ts
// src/reservation.test.ts
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getGreeting, holdTickets } from "./reservation";

describe("holdTickets", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("ends the reservation after exactly 10 minutes", () => {
    const onExpired = vi.fn();
    holdTickets(onExpired);

    vi.advanceTimersByTime(10 * 60_000 - 1);
    expect(onExpired).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(onExpired).toHaveBeenCalledTimes(1);
  });

  it("does nothing after the purchase", () => {
    const onExpired = vi.fn();
    const stop = holdTickets(onExpired);

    stop();
    vi.advanceTimersByTime(60 * 60_000);

    expect(onExpired).not.toHaveBeenCalled();
  });
});

describe("getGreeting", () => {
  it("changes at 18:00", () => {
    expect(getGreeting(new Date(2026, 11, 23, 17, 59))).toBe("Good day");
    expect(getGreeting(new Date(2026, 11, 23, 18, 0))).toBe("Good evening");
  });
});
```

- **`vi.useFakeTimers()`** replaces `setTimeout`, `setInterval` and `Date` with a clock that stands still.
- **`vi.advanceTimersByTime(ms)`** moves this clock. Ten minutes take less than a millisecond.
- **`getGreeting` needs no fake clock**, because the time is a parameter with a default value. In the app you write `getGreeting()`, and in the test you choose the time. In Java, you would give the class a `Clock`.

Why is this so important? A test that uses the real time is green in the morning and red in the evening.

## Setup and cleanup

| Function | Runs | JUnit |
| --- | --- | --- |
| `beforeEach` | Before each test | `@BeforeEach` |
| `afterEach` | After each test | `@AfterEach` |
| `beforeAll` | Once before all tests | `@BeforeAll` |
| `afterAll` | Once after all tests | `@AfterAll` |

There is one difference to JUnit: JUnit creates a new object of the test class for each test. In Vitest, all tests of a file share the variables of the file. So create changeable data **inside** the test, or in `beforeEach`.

## Useful while you work

| Code or command | Effect |
| --- | --- |
| `it.only(...)` | Runs only this test of the file |
| `it.skip(...)` | Leaves this test out |
| `it.todo("refuses a wrong email")` | A reminder that this test is missing |
| `npx vitest price` | Only files with "price" in their path |
| `npx vitest -t "student"` | Only tests with "student" in their name |

Don't forget `it.only` in your code. All the other tests of the file are silently left out. On a server for automatic checks (where the variable `CI` is set), Vitest refuses `only` for this reason.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `expect(promise).rejects...` without `await` | Always `await expect(promise).rejects...` |
| Everything is a mock | Then you test your mocks. Replace only what is slow, dangerous or random |
| Real waiting: `await sleep(2000)` | Fake timers |
| The mock remembers calls from the test before | Create it inside the test |
| `useRealTimers` is forgotten | The next tests hang. Put it into `afterEach` |

## Exercises

**Exercise 1.** Write one table with `it.each` for `getTotal` from Lesson 134.

**Exercise 2.** This function is hard to test. Why? Improve it.

```ts
function createOrderNumber() {
  return `${new Date().getFullYear()}-${Math.floor(Math.random() * 10000)}`;
}
```

**Exercise 3.** Test that `confirmOrder` doesn't send a second mail if the first one worked. Which line in the lesson already does this?

## Solutions

**Exercise 1.**

```ts
it.each([
  { quantity: 1, isStudent: false, total: 1000 },
  { quantity: 1, isStudent: true, total: 800 },
  { quantity: 9, isStudent: false, total: 9000 },
  { quantity: 10, isStudent: false, total: 9000 },
  { quantity: 10, isStudent: true, total: 8000 },
])("costs $total for $quantity tickets (student: $isStudent)", ({ total, ...order }) => {
  expect(getTotal({ ticketPrice: 1000, ...order })).toBe(total);
});
```

**Exercise 2.** It depends on the year and on chance, so it returns something different each time. Make both a parameter:

```ts
function createOrderNumber(year = new Date().getFullYear(), random = Math.random()) {
  return `${year}-${Math.floor(random * 10000)}`;
}

expect(createOrderNumber(2026, 0.5)).toBe("2026-5000");
```

**Exercise 3.** `expect(sendMail).toHaveBeenCalledTimes(1)` in the first test.

## Chapter 1 review

**Key takeaways**

- A test is useful if it finds a mistake that could really happen. Look at limits and combinations.
- Arrange, act, assert, and a name that explains the rule.
- Time, chance and the outside world become parameters. Then the test decides.
- Use mocks only for what is slow, dangerous or random.

**Terminology**

| Term | Meaning |
| --- | --- |
| Unit test | Checks one function or one component alone |
| Matcher | The function after `expect`, for example `toBe` |
| Mock | A replacement that remembers its calls |
| Spy | A mock in the place of an existing function |
| Fake timers | A clock that the test controls |

**Knowledge assessment**

1. What is the difference between `toBe` and `toEqual`?
2. Why should the expected number not be calculated in the test?
3. How do you test something that happens after 10 minutes?
4. Which is better, `vi.mock("./mail")` or a parameter `sendMail`? Why?
5. You have 100% green tests. Is your app free of bugs?

::: details Show the answers
1. `toBe` wants the same value or the same object. `toEqual` compares the content.
2. The same thinking mistake would be in the code and in the test.
3. With `vi.useFakeTimers()` and `vi.advanceTimersByTime(600_000)`.
4. The parameter. The test doesn't know the files, TypeScript checks it, and the code shows what it needs.
5. No. The tests only prove that the tested cases work.
:::
