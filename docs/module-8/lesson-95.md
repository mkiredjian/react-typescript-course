# Lesson 95: Axios

Module 8, Chapter 1. The goal is to know the most popular alternative to `fetch`, and to decide which one you want.

## What is it?

**Axios** is a library for HTTP requests. You will meet it in many existing projects.

```powershell
npm install axios
```

## The same request twice

**With `fetch`:**

```ts
const response = await fetch("/api/products", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ name: "Lamp", price: 40 }),
});
if (!response.ok) throw new Error(`Request failed (${response.status})`);
const product = await response.json();
```

**With Axios:**

```ts
const { data: product } = await axios.post<Product>("/api/products", {
  name: "Lamp",
  price: 40,
});
```

**The differences:**

| | `fetch` | Axios |
| --- | --- | --- |
| Installation | Part of the browser | A package |
| JSON | `JSON.stringify` and `response.json()` | Automatic |
| Status 404 or 500 | No error, check `response.ok` | **Throws an error** |
| Search parameters | `URLSearchParams` | `params: { q: "lap" }` |
| Timeout | `AbortSignal.timeout(5000)` | `timeout: 5000` |
| Code for all requests | Write your own function | Interceptors |
| Upload progress | Not available in a simple way | `onUploadProgress` |

## An instance for your API

Don't use the global `axios` everywhere. Create one **instance** with the settings of your API:

```ts
// src/client.ts
import axios from "axios";
import { fetch } from "./server";

export const client = axios.create({
  baseURL: "/api",
  timeout: 5000,
  adapter: "fetch", // only for the demo: send all requests
  env: { fetch }, //   to the practice server
});
```

In your project, leave out the last two settings and the import of `./server`.

## Interceptors: code for every request

An **interceptor** runs before each request or after each response. It is similar to a filter in Spring.

```text
your code ─► request interceptor ─► server ─► response interceptor ─► your code
```

```ts
// src/interceptors.ts
import { client } from "./client";

let isInstalled = false;

export function installInterceptors(write: (line: string) => void) {
  if (isInstalled) return;
  isInstalled = true;

  client.interceptors.request.use((config) => {
    config.headers.set("Accept-Language", "en");
    write(`→ ${config.method?.toUpperCase()} ${config.url}`);
    return config;
  });

  client.interceptors.response.use(
    (response) => {
      write(`← ${response.status}`);
      return response;
    },
    (error: unknown) => {
      write("← failed");
      return Promise.reject(error);
    },
  );
}
```

**Two rules:**

1. The request interceptor must **return** the `config`. Otherwise nothing is sent.
2. The error function must **reject** again (`Promise.reject(error)` or `throw error`). Otherwise the request looks successful, and `data` is missing.

Typical uses are adding a token (Lesson 100), refreshing it (Lesson 101), and logging.

## Errors

```ts
// src/getMessage.ts
import { isAxiosError } from "axios";

type Problem = { message?: string };

export function getMessage(error: unknown): string {
  if (!isAxiosError<Problem>(error)) return "Something went wrong.";
  if (error.response) {
    return error.response.data.message ?? `Error ${error.response.status}`;
  }
  if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
    return "The server is too slow.";
  }
  return "No connection.";
}
```

- `isAxiosError` is a type guard. After it, TypeScript knows `response`, `code` and `config`.
- `error.response` exists if the server answered, with 404 for example. If it is missing, there was no answer.
- A timeout has the code `ECONNABORTED` or `ETIMEDOUT`, depending on the technique that Axios uses inside. So we check both.

## All together

```tsx
// src/AxiosDemo.tsx
import { useState } from "react";
import { client } from "./client";
import { getMessage } from "./getMessage";
import { installInterceptors } from "./interceptors";

type Product = { id: number; name: string; price: number };

function AxiosDemo() {
  const [lines, setLines] = useState<string[]>([]);
  const write = (line: string) => setLines((previous) => [...previous.slice(-7), line]);

  async function run(action: () => Promise<string>) {
    installInterceptors(write);
    try {
      write(await action());
    } catch (error) {
      write(`Message for the user: ${getMessage(error)}`);
    }
  }

  async function search() {
    const { data } = await client.get<Product[]>("/products", { params: { q: "de" } });
    return data.map((product) => product.name).join(", ");
  }

  async function create() {
    const { data } = await client.post<Product>("/products", { name: "Lamp", price: 40 });
    return `Created with id ${data.id}`;
  }

  async function openMissing() {
    const { data } = await client.get<Product>("/products/99");
    return data.name;
  }

  async function waitTooLong() {
    await client.get("/slow", { timeout: 1000 });
    return "This line is never reached";
  }

  return (
    <>
      <button onClick={() => run(search)}>Search "de"</button>
      <button onClick={() => run(create)}>Create a lamp</button>
      <button onClick={() => run(openMissing)}>Open product 99</button>
      <button onClick={() => run(waitTooLong)}>Slow request</button>
      <pre>{lines.join("\n")}</pre>
    </>
  );
}

export default AxiosDemo;
```

<LiveDemo name="l95-1/AxiosDemo" />

The type in `client.get<Product[]>` is again only a promise from you. Axios doesn't check the data.

## Which one should I use?

- **`fetch` with your own small function** (Lesson 93): nothing to install, and enough for most apps. This course continues with it.
- **Axios:** useful if you need interceptors, upload progress, or if your team already uses it.

The choice is less important than it looks. If all requests are in an API layer, you can change it in one file. Your components and TanStack Query don't notice.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `if (!response.ok)` with Axios | `ok` doesn't exist there. Errors arrive in `catch` |
| Using `response` as the data | The data is in `response.data` |
| An interceptor installed inside a component without protection | It is added again with each call. Install it once, when the app starts |
| An error interceptor without `reject` | The caller thinks it worked |

## Exercises

**Exercise 1.** Rewrite with Axios:

```ts
const response = await fetch(`/api/books?${new URLSearchParams({ page: "2" })}`);
if (!response.ok) throw new Error("Failed");
const books = await response.json();
```

**Exercise 2.** With this interceptor, the app no longer reports "404". Instead you see `Cannot destructure property 'data'` of `undefined`. Why?

```ts
client.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error(error);
  },
);
```

## Solutions

**Exercise 1.** `const { data: books } = await client.get("/books", { params: { page: 2 } });`

**Exercise 2.** The function returns nothing, so the promise is **fulfilled** with `undefined`. The caller thinks it worked and reads `data` from `undefined`. So the real error is hidden behind a new one. Add `return Promise.reject(error);`.

## Chapter 1 review

**Key takeaways**

- The address names a thing, and the method says what to do with it.
- `fetch` throws an error only if there is no answer. Check `response.ok`.
- Keep requests in an API layer. Components know products, not status codes.
- Write data in event handlers, prevent double clicks, and never lose the user's input.

**Terminology**

| Term | Meaning |
| --- | --- |
| REST | A style for APIs with addresses for things and methods for actions |
| Status code | A number that says how the request ended |
| Payload | The data that is sent |
| API layer | The files that know how to talk to the server |
| Interceptor | Code that runs for each request or response |

**Knowledge assessment**

1. What is the difference between 401 and 403?
2. Why should a `POST` not be repeated automatically?
3. Is a value in `VITE_API_KEY` secret?
4. What happens in `fetch` and in Axios when the server answers with 500?

::: details Show the answers
1. 401: we don't know who you are. 403: we know you, but you are not allowed.
2. It could create the same thing twice.
3. No. It is part of the JavaScript that every visitor downloads.
4. `fetch` returns a response with `ok: false`. Axios throws an error.
:::
