# Lesson 152: Error handling with a plan

Module 13, Chapter 2. The goal is one clear strategy for errors, instead of a `try/catch` here and there.

You already know the tools: error boundaries (Lesson 76), `ApiError` (Lesson 93), retries (Lesson 102). Now we put them together.

## Two kinds of errors

| | Expected | Unexpected |
| --- | --- | --- |
| Example | Wrong password, sold out, no connection | `Cannot read properties of undefined` |
| Whose fault? | Nobody's. It is a part of life | A bug in the program |
| What does the user need? | An explanation, and a way to continue | An apology, and a way to continue |
| Who must know? | Nobody | **The developers** |
| Where is it handled? | At the place where it happens | In one place for everything |

In Java, this is a little like checked and unchecked exceptions. TypeScript has no `throws`. A function doesn't tell you what it can throw, and `catch (error)` gives you `unknown`.

## Expected errors are results

If a function can fail in a known way, say so **in the type**:

```ts
// src/voucher.ts
export type VoucherResult =
  | { status: "ok"; percent: number }
  | { status: "unknown" }
  | { status: "expired"; since: string };

const vouchers: Record<string, { percent: number; until: string }> = {
  WINTER20: { percent: 20, until: "2027-02-28" },
  SUMMER10: { percent: 10, until: "2026-08-31" },
};

export function checkVoucher(code: string, today: string): VoucherResult {
  const voucher = vouchers[code.trim().toUpperCase()];
  if (!voucher) return { status: "unknown" };
  if (voucher.until < today) return { status: "expired", since: voucher.until };
  return { status: "ok", percent: voucher.percent };
}
```

Compare it with `throw new Error("expired")`: now the caller **sees** all possibilities, and TypeScript reminds them if one is forgotten. This is a discriminated union (Lesson 37), as `sealed interface` in Java.

**Use `throw`** for what the caller can't solve: no connection, a broken answer, a bug. TanStack Query also needs a thrown error to recognize a failed request.

## One function for all messages

```ts
// src/errors.ts
export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export type UserMessage = { text: string; canRetry: boolean };

export function toUserMessage(error: unknown): UserMessage {
  if (error instanceof ApiError) {
    if (error.status === 401) return { text: "Please log in again.", canRetry: false };
    if (error.status === 403) return { text: "You may not do this.", canRetry: false };
    if (error.status === 404) return { text: "This doesn't exist anymore.", canRetry: false };
    if (error.status === 429) return { text: "Too many requests. Please wait.", canRetry: true };
    if (error.status >= 500) return { text: "Our server has a problem.", canRetry: true };
  }
  if (error instanceof DOMException && error.name === "TimeoutError") {
    return { text: "This takes too long.", canRetry: true };
  }
  if (error instanceof TypeError && /fetch|network|load failed/i.test(error.message)) {
    return { text: "No connection to the internet.", canRetry: true };
  }
  return { text: "Something went wrong. We have been informed.", canRetry: false };
}

/** Is it worth informing the developers? */
export function isUnexpected(error: unknown): boolean {
  if (error instanceof ApiError) return error.status >= 500 || error.status === 400;
  return !toUserMessage(error).canRetry;
}
```

1. **The status, not the text, decides.** Texts change, and they may be in another language.
2. **`canRetry`** decides about the button "Try again". For 403, it would only annoy people.
3. **`TypeError`**: `fetch` throws one if there is no connection. The text is different in each browser, so there are several words. Unfortunately, bugs are often a `TypeError` too. That is why we look at the text.
4. **The last line** never shows `error.message`. It might be technical, or even contain secrets.

A good message answers three questions: **What happened? Is my data safe? What can I do now?** "Our server has a problem. Your order has not been sent. Please try again in a few minutes." is better than "Error 503".

## Reporting

An error in the browser of a customer is invisible for you. So the app must report it:

```ts
// src/report.ts
import { isUnexpected } from "./errors";

type Report = { name: string; message: string; stack?: string; path: string; area: string };

const alreadySent = new Set<string>();

export function createReport(error: unknown, area: string, path: string): Report {
  const { name, message, stack } = error instanceof Error ? error : new Error(String(error));
  return { name, message: hidePersonalData(message), stack, path, area };
}

export function hidePersonalData(text: string): string {
  return text
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "[email]")
    .replace(/\b(?:\d[ -]?){12,19}\b/g, "[number]")
    .replace(/(token|password|key)=[^&\s]+/gi, "$1=[hidden]");
}

/** Informs the developers, but only once for each problem. */
export function report(
  error: unknown,
  area: string,
  send: (report: Report) => void = (body) =>
    navigator.sendBeacon("/api/client-errors", JSON.stringify(body)),
) {
  if (!isUnexpected(error)) return;
  const data = createReport(error, area, window.location.pathname);
  const key = `${data.name}:${data.message}:${area}`;
  if (alreadySent.has(key)) return;
  alreadySent.add(key);
  send(data);
}
```

- **Personal data doesn't belong into logs.** Not even by accident, inside a message. In the EU, this is also a legal question.
- **Only `pathname`**, without the part after `?`. A search text or a token could be in there.
- **Only once.** An error inside a loop would otherwise send a thousand reports.
- **`sendBeacon`** works even if the user is just closing the page.

In a real project, use a finished service such as Sentry. It groups the same errors, and shows the original code with source maps. The questions stay the same: what do you send, and what do you leave out?

## Everything in place

```tsx
// src/SafeArea.tsx
import type { ReactNode } from "react";
import { ErrorBoundary } from "react-error-boundary";
import { toUserMessage } from "./errors";
import { report } from "./report";

/** A part of the page that can fail without taking the rest with it. */
function SafeArea({ name, children }: { name: string; children: ReactNode }) {
  return (
    <ErrorBoundary
      onError={(error) => report(error, name)}
      fallbackRender={({ error, resetErrorBoundary }) => (
        <div role="alert" className="card">
          <p>{toUserMessage(error).text} The rest of the page still works.</p>
          <button onClick={resetErrorBoundary}>Show again</button>
        </div>
      )}
    >
      {children}
    </ErrorBoundary>
  );
}

export default SafeArea;
```

```tsx
// src/main-errors.tsx
import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { ApiError } from "./errors";
import { report } from "./report";

export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error, query) => report(error, `query ${String(query.queryKey[0])}`),
  }),
  mutationCache: new MutationCache({ onError: (error) => report(error, "mutation") }),
  defaultOptions: {
    queries: {
      retry: (count, error) =>
        count < 2 && !(error instanceof ApiError && error.status < 500 && error.status !== 429),
    },
  },
});

// Errors that nobody has caught, for example in event handlers
export function listenToUncaughtErrors() {
  window.addEventListener("error", (event) => report(event.error, "window"));
  window.addEventListener("unhandledrejection", (event) => report(event.reason, "promise"));
}
```

| Where the error happens | Who catches it |
| --- | --- |
| While rendering | The nearest `SafeArea` |
| Loading data | `isError` in the component, and the `QueryCache` reports it |
| Saving data | `isError` or `onError` of the mutation |
| In an event handler | `try/catch` there. If forgotten: `unhandledrejection` |

The `retry` rule: a 404 stays a 404, even at the third attempt. Only repeat what can change.

## Try it

```tsx
// src/ErrorLab.tsx
import { useState } from "react";
import SafeArea from "./SafeArea";
import { ApiError, isUnexpected, toUserMessage } from "./errors";
import { hidePersonalData } from "./report";

const errors: Record<string, unknown> = {
  "No connection": new TypeError("Failed to fetch"),
  "403 from the server": new ApiError(403, "Role ADMIN required for anna@mail.com"),
  "503 from the server": new ApiError(503, "upstream timeout db-7"),
  "A bug": new TypeError("Cannot read properties of undefined (reading 'name')"),
};

function Statistics() {
  const [isBroken, setIsBroken] = useState(false);
  if (isBroken) throw errors["A bug"];
  return (
    <div className="card">
      Statistics <button onClick={() => setIsBroken(true)}>Break this area</button>
    </div>
  );
}

function ErrorLab() {
  const [name, setName] = useState("No connection");
  const error = errors[name];
  const { text, canRetry } = toUserMessage(error);

  return (
    <>
      <label>
        What happens?{" "}
        <select value={name} onChange={(event) => setName(event.target.value)}>
          {Object.keys(errors).map((key) => (
            <option key={key}>{key}</option>
          ))}
        </select>
      </label>
      <p>
        The user reads: <strong>{text}</strong> {canRetry && <button>Try again</button>}
      </p>
      <p className="hint">
        For the developers: {isUnexpected(error) ? hidePersonalData(String(error)) : "no report"}
      </p>
      <SafeArea name="statistics">
        <Statistics />
      </SafeArea>
    </>
  );
}

export default ErrorLab;
```

<LiveDemo name="l152-1/ErrorLab" />

```tsx
// src/errors.test.tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import SafeArea from "./SafeArea";
import { ApiError, isUnexpected, toUserMessage } from "./errors";
import { createReport, report } from "./report";
import { checkVoucher } from "./voucher";

describe("checkVoucher", () => {
  it.each([
    ["winter20 ", { status: "ok", percent: 20 }],
    ["SUMMER10", { status: "expired", since: "2026-08-31" }],
    ["HELLO", { status: "unknown" }],
  ])("checks '%s'", (code, result) => {
    expect(checkVoucher(code, "2026-12-23")).toEqual(result);
  });
});

describe("messages", () => {
  it("never shows technical details", () => {
    const { text } = toUserMessage(new Error("SQLException in UserDao:42"));
    expect(text).not.toContain("SQL");
  });

  it("offers a retry only if it can help", () => {
    expect(toUserMessage(new TypeError("Failed to fetch")).canRetry).toBe(true);
    expect(toUserMessage(new ApiError(403, "")).canRetry).toBe(false);
  });

  it("knows the difference between no connection and a bug", () => {
    expect(isUnexpected(new TypeError("Failed to fetch"))).toBe(false);
    expect(isUnexpected(new TypeError("x is undefined"))).toBe(true);
    expect(isUnexpected(new ApiError(404, ""))).toBe(false);
  });
});

describe("reports", () => {
  it("contain no personal data", () => {
    const error = new Error("anna@mail.com, card 4111 1111 1111 1111, ?token=abc123");
    expect(createReport(error, "x", "/").message).toBe("[email], card [number], ?token=[hidden]");
  });

  it("are sent once for the same problem", () => {
    const send = vi.fn();
    report(new Error("Same"), "cart", send);
    report(new Error("Same"), "cart", send);
    expect(send).toHaveBeenCalledTimes(1);
  });
});

it("keeps the rest of the page alive", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  navigator.sendBeacon = vi.fn(() => true);
  const user = userEvent.setup();
  let isBroken = true;
  function Area() {
    if (isBroken) throw new Error("Bug");
    return <p>Works again</p>;
  }
  render(
    <>
      <h1>Shop</h1>
      <SafeArea name="area">
        <Area />
      </SafeArea>
    </>,
  );
  expect(screen.getByRole("heading", { name: "Shop" })).toBeVisible();
  expect(screen.getByRole("alert")).toHaveTextContent("The rest of the page still works");

  isBroken = false;
  await user.click(screen.getByRole("button", { name: "Show again" }));
  expect(screen.getByText("Works again")).toBeVisible();
});
```

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `catch {}` without a word | The worst of all. Handle it, or let it go on |
| `catch (e) { console.log(e) }` | The user sees nothing, and you see nothing |
| `try/catch` in every function | Catch where you can **do** something |
| `alert(error.message)` | `toUserMessage` |
| The whole request in the report | Only what you need for the search |

## Exercises

**Exercise 1.** Expected or unexpected? a) The email is already registered. b) The server sends HTML instead of JSON. c) The user has closed the laptop during the request.

**Exercise 2.** What is wrong here?

```ts
async function save() {
  try {
    await api.save(form);
  } catch (error) {
    console.error(error);
  }
  showMessage("Saved!");
}
```

**Exercise 3.** Extend `checkVoucher`: a voucher can require a minimum order. What do you change, and who helps you to find all places?

## Solutions

**Exercise 1.** a) Expected. b) Unexpected, somebody must repair it. c) Expected.

**Exercise 2.** The user reads "Saved!" even if it failed. The success message belongs into the `try` block, and the `catch` block must inform the user.

**Exercise 3.** Add `{ status: "too-small"; minimum: number }` to the union. If all callers use a `switch` with a `never` check (Lesson 37), TypeScript shows each place where the new case is missing.
