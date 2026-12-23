# Lesson 150: Input validation and safe communication

Module 13, Chapter 1. The goal is to check data at every border, and to talk to an API safely.

## Borders

Inside your app, TypeScript helps you. At the borders, it knows nothing:

```text
        ┌───────────── your app: types are true ─────────────┐
Form ──►│                                                    │──► API request
URL  ──►│                                                    │
API  ──►│  At every arrow: check first, then trust.          │
Storage►│                                                    │
Message►│                                                    │
        └────────────────────────────────────────────────────┘
```

| Border | Example | What can go wrong |
| --- | --- | --- |
| Form | An amount | `NaN`, a negative number |
| Address | `?page=abc`, `/products/-1` | Everybody can write anything there |
| API | A price as a text | A new version of the server |
| `localStorage` | A cart from last year | An old format |
| `postMessage` | A payment window | A message from a foreign page |

**Parse, don't validate.** This saying means: don't only ask "is it right?", but turn the unknown data into a type. After that, nobody has to ask again. Zod does exactly this.

## One schema for both sides

If the backend is also written in TypeScript, both sides can use the same file. With Java, the rules exist twice: once in Zod for quick messages, and once as Bean Validation for the protection. That is all right. **The server has the last word**, and the app must be able to show its messages (Lesson 129).

## The address as input

```ts
// src/listParams.ts
import { z } from "zod";

const listSchema = z.object({
  q: z.string().trim().max(100).catch(""),
  page: z.coerce.number().int().min(1).max(10_000).catch(1),
  sort: z.enum(["name", "price"]).catch("name"),
});

export type ListParams = z.infer<typeof listSchema>;

export function readListParams(search: URLSearchParams): ListParams {
  return listSchema.parse(Object.fromEntries(search));
}
```

`.catch(1)` uses a default instead of an error. For an address, this is the right reaction: a page with `?page=abc` should simply show page 1. For a payment, it would be wrong.

## Building addresses for requests

This looks harmless:

```ts
fetch(`/api/users/${name}`); // ❌
```

If `name` is `../admin/delete-all`, the browser turns `/api/users/../admin/delete-all` into `/api/admin/delete-all`. Your app sends a request that you never wrote. This is called **path traversal**. So each part must be encoded:

```ts
// src/apiPath.ts

/** apiPath`/users/${name}/orders` encodes each value. */
export function apiPath(parts: TemplateStringsArray, ...values: (string | number)[]): string {
  return values.reduce<string>((path, value, index) => {
    const text = String(value);
    if (text === "" || text === "." || text === "..") {
      throw new Error("This value can't be a part of an address");
    }
    return path + encodeURIComponent(text) + parts[index + 1];
  }, `/api${parts[0]}`);
}
```

```ts
apiPath`/users/${"../admin"}`; // "/api/users/..%2Fadmin"
```

A function before a template text is called a **tagged template**. It receives the fixed parts and the values separately, so it can treat them differently. `encodeURIComponent` doesn't change dots, so `..` alone is refused.

In Java, you know the same idea from SQL: never put values into the text, but use `PreparedStatement`.

For parameters after the `?`, use `URLSearchParams` (Lesson 93).

```ts
// src/borders.test.ts
import { describe, expect, it } from "vitest";
import { apiPath } from "./apiPath";
import { readListParams } from "./listParams";

describe("readListParams", () => {
  it("reads correct values", () => {
    expect(readListParams(new URLSearchParams("q= lamp &page=3&sort=price"))).toEqual({
      q: "lamp",
      page: 3,
      sort: "price",
    });
  });

  it.each(["", "page=abc&sort=drop", "page=-1", "page=1.5", "page=99999999"])(
    "uses safe values for '%s'",
    (text) => {
      expect(readListParams(new URLSearchParams(text))).toEqual({ q: "", page: 1, sort: "name" });
    },
  );
});

describe("apiPath", () => {
  it("builds normal addresses", () => {
    expect(apiPath`/users/${7}/orders`).toBe("/api/users/7/orders");
    expect(apiPath`/tags/${"rock & roll"}`).toBe("/api/tags/rock%20%26%20roll");
  });

  it("can't leave its folder", () => {
    const address = new URL(apiPath`/users/${"../admin"}`, "https://shop.example");
    expect(address.pathname).toBe("/api/users/..%2Fadmin");
    expect(() => apiPath`/users/${".."}/x`).toThrow();
  });
});
```

See what the browser really does with a value:

```tsx
// src/PathLab.tsx
import { useState } from "react";
import { apiPath } from "./apiPath";

const getPath = (path: string) => new URL(path, "https://shop.example").pathname;

function readSafePath(name: string) {
  try {
    return getPath(apiPath`/users/${name}`);
  } catch (error) {
    return error instanceof Error ? `Refused: ${error.message}` : "Refused";
  }
}

function PathLab() {
  const [name, setName] = useState("../admin/delete-all");

  return (
    <>
      <label>
        Name: <input value={name} size={26} onChange={(event) => setName(event.target.value)} />
      </label>
      <p>
        ❌ Text only: <code>{getPath(`/api/users/${name}`)}</code>
      </p>
      <p>
        ✅ apiPath: <code>{readSafePath(name)}</code>
      </p>
    </>
  );
}

export default PathLab;
```

<LiveDemo name="l150-1/PathLab" />

Try `anna`, `..` and `anna?admin=true`.

## Messages between windows

A payment window or an `<iframe>` can send messages with `postMessage`. **Every** page can do this, so check the sender:

```ts
window.addEventListener("message", (event) => {
  if (event.origin !== "https://pay.example.com") return; // who?
  const message = paymentSchema.safeParse(event.data);     // what?
  if (message.success) showResult(message.data);
});
```

And never send with `"*"` as the target, but with the exact address: `frame.postMessage(data, "https://pay.example.com")`.

## Safe communication

| Rule | Reason |
| --- | --- |
| Always HTTPS, also for images and fonts | Others in the same WLAN can't read or change it |
| Nothing personal in the address | Addresses are in logs, in the history and in statistics |
| `credentials: "include"` only for your own API | Otherwise you send cookies to others |
| A time limit for requests | `AbortSignal.timeout(10_000)` (Lesson 102) |
| Technical messages stay on the server | "SQLSyntaxErrorException at UserDao:42" helps attackers |

**CORS is not a protection for your server.** It only stops *browsers* on foreign pages from reading the answers. A script or Postman ignores it. So `Access-Control-Allow-Origin: *` with a login is a mistake, but a strict CORS setting doesn't replace the check of the user.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `Number(params.get("page"))` without a check | `NaN` goes to the server. Use a schema with `.catch` |
| `as User` for an answer | `userSchema.parse(...)` |
| Checking only in the app | The server must check too |
| A very strict pattern for names | "O'Brien" and "Մովսես" are real names. Limit only the length |

The last one is important: input validation doesn't protect against XSS or SQL injection. Names may contain `'` or `<`. The protection is to treat text **as text** at the place where you use it: `{name}` in React, and `PreparedStatement` in SQL.

## Exercises

**Exercise 1.** Find the borders in Project 3 (online shop). Where does unknown data come in?

**Exercise 2.** What is wrong with `fetch("/api/search?q=" + text)` if a user searches for `C&A`?

**Exercise 3.** Write a function `loadTheme()` that reads `"light"` or `"dark"` from `localStorage`, and never fails.

## Solutions

**Exercise 1.** The filters in the address, the id of the product, the answers of the server, the cart in `localStorage`, and the checkout form.

**Exercise 2.** The server receives `q=C` and a second parameter `A`. With `new URLSearchParams({ q: text })`, it becomes `q=C%26A`.

**Exercise 3.**

```ts
const themeSchema = z.enum(["light", "dark"]).catch("light");

function loadTheme() {
  try {
    return themeSchema.parse(localStorage.getItem("theme"));
  } catch {
    return "light"; // the storage is blocked
  }
}
```
