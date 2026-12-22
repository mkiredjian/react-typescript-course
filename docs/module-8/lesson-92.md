# Lesson 92: REST APIs, and a server to practice with

Module 8, Chapter 1. The goal is to understand the conversation between your React app and a server.

## Where does the data come from?

A React app runs in the browser. The real data is in a database, and the browser must never talk to a database directly. Between them is a server with an **API**:

```text
React app  ──  HTTP request  ─►  API server  ──►  Database
(browser)  ◄─  JSON response ──  (Spring Boot,
                                  Node.js, ...)
```

Lesson 27 showed the basics of `fetch`. In this module you learn how professional apps do it: with types, errors, a cache, and a login.

## A request and a response

```text
POST /api/products HTTP/1.1            the method and the address
Content-Type: application/json         headers: information about the request
Authorization: Bearer eyJhbGci...

{ "name": "Lamp", "price": 40 }        the body: the data
```

```text
HTTP/1.1 201 Created                   the status code
Content-Type: application/json

{ "id": 5, "name": "Lamp", "price": 40 }
```

## REST: addresses for things, methods for actions

Most APIs follow the **REST** style. The address names a **thing**, and the method says what to do with it:

| Method | Address | Meaning | Usual answer |
| --- | --- | --- | --- |
| `GET` | `/api/products` | Read all | 200 with a list |
| `GET` | `/api/products/5` | Read one | 200, or 404 |
| `POST` | `/api/products` | Create one | 201 with the new product |
| `PUT` | `/api/products/5` | Replace it completely | 200 |
| `PATCH` | `/api/products/5` | Change some fields | 200 |
| `DELETE` | `/api/products/5` | Delete it | 204, without a body |

An address like `/api/getProducts` or `/api/deleteProduct?id=5` is not REST, because the action is in the address.

**What happens if you send the same request twice?** `GET`, `PUT` and `DELETE` have the same result as sending it once. `POST` may create two products. That is why a double click on "Save" is dangerous, and why libraries repeat a failed `GET` automatically, but not a `POST`.

## Status codes

| Code | Meaning | What your app does |
| --- | --- | --- |
| 200, 201 | It worked | Show the data |
| 204 | It worked, no body | Don't call `response.json()` |
| 400, 422 | The data is wrong | Show the errors next to the fields |
| 401 | Not logged in | Go to the login |
| 403 | Logged in, but not allowed | Show a message |
| 404 | Doesn't exist | Show "not found" |
| 409 | Conflict, for example the name is taken | Explain it |
| 429 | Too many requests | Wait, then try again |
| 500–599 | The server has a problem | "Please try again later" |

A simple rule: **4** means "you made a mistake", **5** means "the server made a mistake".

## The practice server

For the lessons we need a server that is always there. So we use a small imitation that runs **in the browser**. It has a function with the name `fetch`, which works like the real one: it takes the same arguments and returns a real `Response`.

You don't have to understand this file. Copy it if you want to type the examples yourself.

::: details Show src/server.ts
```ts
// src/server.ts
import { useSyncExternalStore } from "react";

type LogEntry = { id: number; text: string; status: string };

const products = [
  { id: 1, name: "Laptop", price: 900, liked: false },
  { id: 2, name: "Mouse", price: 20, liked: false },
  { id: 3, name: "Desk", price: 250, liked: true },
];
let nextId = 4;

const books = Array.from({ length: 23 }, (_, index) => ({
  id: index + 1,
  title: `Book ${index + 1}`,
}));

// ---- The log of all requests ----
let log: LogEntry[] = [];
let isOffline = false;
const listeners = new Set<() => void>();

function changeLog(next: LogEntry[]) {
  log = next;
  listeners.forEach((listener) => listener());
}

export function clearLog() {
  changeLog([]);
}

export function setOffline(value: boolean) {
  isOffline = value;
}

export function useLog() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => log,
  );
}

// ---- Login: each token is valid for a few seconds ----
const tokenLifetime = 8000;
const tokens = new Map<string, number>();
let hasSession = false; // in reality: a cookie that JavaScript can't read

function createToken() {
  const token = `token-${tokens.size + 1}`;
  tokens.set(token, Date.now() + tokenLifetime);
  return { accessToken: token };
}

function isLoggedIn(request: Request) {
  const token = request.headers.get("Authorization")?.replace("Bearer ", "") ?? "";
  return (tokens.get(token) ?? 0) > Date.now();
}

// ---- The answers ----
const json = (body: unknown, status = 200) => Response.json(body, { status });
const problem = (status: number, message: string, errors?: Record<string, string>) =>
  json({ message, errors }, status);

let flakyCount = 0;

async function answer(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const [, , resource, idText] = url.pathname.split("/");
  const id = Number(idText);
  const route = `${request.method} ${resource}`;

  if (resource === "products" && idText !== undefined) {
    const index = products.findIndex((product) => product.id === id);
    if (index === -1) return problem(404, "This product doesn't exist");
    if (request.method === "PATCH") {
      if (id === 2) return problem(500, "The server has a problem with the mouse");
      products[index] = { ...products[index], ...(await request.json()) };
    }
    if (request.method === "DELETE") {
      products.splice(index, 1);
      return new Response(null, { status: 204 });
    }
    return json(products[index]);
  }

  switch (route) {
    case "GET products": {
      const query = url.searchParams.get("q")?.toLowerCase() ?? "";
      return json(products.filter((product) => product.name.toLowerCase().includes(query)));
    }
    case "POST products": {
      const { name, price } = await request.json();
      const errors: Record<string, string> = {};
      if (!name) errors.name = "Please enter a name";
      if (!(price > 0)) errors.price = "The price must be greater than 0";
      if (Object.keys(errors).length > 0) return problem(422, "Please check your input", errors);
      if (products.some((product) => product.name === name)) {
        return problem(409, `There is already a product "${name}"`);
      }
      const product = { id: nextId++, name, price, liked: false };
      products.push(product);
      return json(product, 201);
    }
    case "GET books": {
      const page = Number(url.searchParams.get("page") ?? 1);
      const size = 5;
      return json({
        items: books.slice((page - 1) * size, page * size),
        page,
        pageCount: Math.ceil(books.length / size),
      });
    }
    case "POST login": {
      const { email, password } = await request.json();
      if (email !== "anna@example.com" || password !== "demo") {
        return problem(401, "The email or the password is wrong");
      }
      hasSession = true;
      return json(createToken());
    }
    case "POST refresh":
      return hasSession ? json(createToken()) : problem(401, "Please log in");
    case "POST logout":
      hasSession = false;
      return new Response(null, { status: 204 });
    case "GET me":
      return isLoggedIn(request)
        ? json({ name: "Anna", email: "anna@example.com" })
        : problem(401, "The token is missing or too old");
    case "GET orders":
      return isLoggedIn(request)
        ? json([{ id: 31, total: 920 }])
        : problem(401, "The token is missing or too old");
    case "GET flaky":
      flakyCount += 1;
      return flakyCount % 3 === 0
        ? json({ text: "It worked at the third attempt" })
        : problem(503, "The server is busy");
    case "GET broken":
      return problem(500, "Something went wrong on the server");
    default:
      return problem(404, "This address doesn't exist");
  }
}

function wait(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    signal.throwIfAborted();
    const timer = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(signal.reason);
    });
  });
}

let nextLogId = 1;

/** Works like the real `fetch`, but the answers come from this file. */
export async function fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const request = new Request(input, init);
  const { pathname, search } = new URL(request.url);
  const entry = { id: nextLogId++, text: `${request.method} ${pathname}${search}`, status: "..." };
  const finish = (status: string) =>
    changeLog(log.map((item) => (item.id === entry.id ? { ...item, status } : item)));
  changeLog([...log.slice(-5), entry]);

  try {
    await wait(pathname === "/api/slow" ? 10_000 : 600, request.signal);
  } catch (error) {
    finish("cancelled");
    throw error;
  }
  if (isOffline) {
    finish("no connection");
    throw new TypeError("Failed to fetch");
  }
  const response = await answer(request);
  finish(String(response.status));
  return response;
}
```
:::

A second file shows all requests, like the **Network** tab of the browser:

```tsx
// src/NetworkLog.tsx
import { clearLog, setOffline, useLog } from "./server";

function NetworkLog() {
  const log = useLog();

  return (
    <div className="card">
      <strong>Network</strong> <button onClick={clearLog}>Clear</button>{" "}
      <label>
        <input type="checkbox" onChange={(event) => setOffline(event.target.checked)} /> No
        connection
      </label>
      {log.length === 0 && <p className="hint">No requests yet</p>}
      {log.map((entry) => (
        <div key={entry.id}>
          <code>{entry.text}</code> → {entry.status}
        </div>
      ))}
    </div>
  );
}

export default NetworkLog;
```

### Try the server

```tsx
// src/RequestExplorer.tsx
import { useState } from "react";
import NetworkLog from "./NetworkLog";
import { fetch } from "./server"; // remove this line to use the real fetch

type Example = { label: string; url: string; method?: string; body?: unknown };

const examples: Example[] = [
  { label: "All products", url: "/api/products" },
  { label: "Product 1", url: "/api/products/1" },
  { label: "Product 99", url: "/api/products/99" },
  {
    label: "Create a lamp",
    url: "/api/products",
    method: "POST",
    body: { name: "Lamp", price: 40 },
  },
  { label: "Create without a name", url: "/api/products", method: "POST", body: { price: 40 } },
  { label: "Delete product 3", url: "/api/products/3", method: "DELETE" },
  { label: "A server error", url: "/api/broken" },
];

function RequestExplorer() {
  const [result, setResult] = useState("");

  async function send({ url, method = "GET", body }: Example) {
    setResult("Loading...");
    try {
      const response = await fetch(url, {
        method,
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
      const text = await response.text();
      setResult(`Status ${response.status}, ok: ${response.ok}\n${text || "(no body)"}`);
    } catch (error) {
      setResult(`No answer: ${String(error)}`);
    }
  }

  return (
    <>
      {examples.map((example) => (
        <button key={example.label} onClick={() => send(example)}>
          {example.label}
        </button>
      ))}
      <pre style={{ whiteSpace: "pre-wrap" }}>{result}</pre>
      <NetworkLog />
    </>
  );
}

export default RequestExplorer;
```

<LiveDemo name="l92-1/RequestExplorer" />

**Try this:**

1. Press "Create a lamp" twice. The second answer is 409, because the name is taken.
2. Press "Delete product 3" twice. The first answer is 204 without a body, the second is 404.
3. Check "No connection" and send a request. Now there is **no answer at all**, and `fetch` throws an error.

Point 3 is important. There are two kinds of problems:

| | The server says no | No answer |
| --- | --- | --- |
| Example | 404, 500 | No connection, wrong address, blocked by CORS |
| `fetch` | Returns a response with `ok: false` | Throws a `TypeError` |

`fetch` does **not** throw for a 404 or a 500. Forgetting this is the most common mistake with `fetch`.

## The same server in Spring Boot

If you know Java, this is the other side of the conversation:

```java
record Product(Long id, String name, BigDecimal price) {}
record NewProduct(@NotBlank String name, @Positive BigDecimal price) {}

@RestController
@RequestMapping("/api/products")
class ProductController {
  private final ProductService service;

  ProductController(ProductService service) {
    this.service = service;
  }

  @GetMapping
  List<Product> findAll(@RequestParam(defaultValue = "") String q) {
    return service.search(q);
  }

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  Product create(@Valid @RequestBody NewProduct input) {
    return service.create(input);
  }

  @DeleteMapping("/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void delete(@PathVariable Long id) {
    service.delete(id);
  }
}
```

The TypeScript type `Product` and the Java record describe the same JSON. Nothing connects them automatically, so they can differ after a change. Lesson 93 shows how to notice that.

## Watch real requests

Press `F12` in Chrome and open the tab **Network**. Choose **Fetch/XHR** to hide images and scripts. For each request you see:

- **Headers:** the address, the method, the status code.
- **Payload:** what your app sent.
- **Preview / Response:** what the server answered.

If something doesn't work, look here **first**. You see at once whether the problem is in the request, in the server, or in your React code.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| Expecting an exception for 404 or 500 | Check `response.ok` |
| `response.json()` after a 204 | There is no body, so it throws an error |
| No `Content-Type` when sending JSON | Set `"Content-Type": "application/json"` |
| An object as the body | `JSON.stringify(...)` |
| The action in the address, `/api/deleteProduct` | Use the method |

## Exercises

**Exercise 1.** Write the method and the address: (a) all orders of customer 7, (b) change only the email of customer 7, (c) delete order 31.

**Exercise 2.** Which status code fits? (a) The password is wrong. (b) A normal user opens the admin area. (c) The price is negative. (d) The database is not available.

**Exercise 3.** A user clicks on "Pay" twice because the page is slow. What can happen, and what helps?

## Solutions

**Exercise 1.** (a) `GET /api/customers/7/orders`. (b) `PATCH /api/customers/7`. (c) `DELETE /api/orders/31`.

**Exercise 2.** (a) 401. (b) 403. (c) 422 or 400. (d) 500 or 503.

**Exercise 3.** Two payments, because `POST` isn't safe to repeat. Disable the button while the request is running. The server must also protect itself, for example with a unique id for each order.
