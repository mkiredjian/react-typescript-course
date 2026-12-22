# Lesson 93: A typed API layer with fetch

Module 8, Chapter 1. The goal is to keep all requests in one place, with correct types and clear errors.

## The problem

Many beginners write `fetch` directly into the components:

```tsx
useEffect(() => {
  fetch("/api/products")
    .then((response) => response.json())
    .then((data) => setProducts(data));
}, []);
```

This has four problems:

1. A 500 is treated like success, because nobody checks `response.ok`.
2. `data` has the type `any`, so TypeScript can't help.
3. The address is repeated in many components.
4. The component knows too much about HTTP.

## The solution: layers

```text
Component      knows:  products, loading, error
    │
api.ts         knows:  which address, which type
    │
http.ts        knows:  how a request works, status codes, errors
    │
fetch
```

It is the same idea as Controller, Service and Repository in Spring: each layer has one job.

## Layer 1: `http.ts`

First, our own error class. It keeps the status code, so the app can react to it:

```ts
// src/http.ts
import { fetch } from "./server"; // remove this line to use the real fetch

export class ApiError extends Error {
  readonly status: number;
  readonly fieldErrors: Record<string, string>;

  constructor(status: number, message: string, fieldErrors: Record<string, string> = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

type ErrorBody = { message?: string; errors?: Record<string, string> };

async function createError(response: Response): Promise<ApiError> {
  // The body of an error may be HTML or empty, so this must not fail
  const body: ErrorBody = await response.json().catch(() => ({}));
  const message = body.message ?? `Request failed (${response.status})`;
  return new ApiError(response.status, message, body.errors);
}

type Options = { method?: string; body?: unknown; signal?: AbortSignal };

export async function request(url: string, options: Options = {}): Promise<unknown> {
  const { method = "GET", body, signal } = options;

  const response = await fetch(url, {
    method,
    signal,
    headers: body === undefined ? {} : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (!response.ok) throw await createError(response);
  if (response.status === 204) return undefined;
  return response.json();
}
```

**Line by line:**

1. `ApiError extends Error`, so it works with `try/catch` and has a stack trace, like any other error.
2. The fields are declared above the constructor. The short form `constructor(readonly status: number)` isn't allowed with Vite's setting `erasableSyntaxOnly`.
3. `.catch(() => ({}))`: if a proxy answers with an HTML page, `json()` fails. Then we use an empty object, and the user still gets a useful message.
4. `request` returns `unknown`, not `any`. The next layer must say what the data is.

## Layer 2: `api.ts`

```ts
// src/api.ts
import { request } from "./http";

export type Product = { id: number; name: string; price: number };

function isProduct(value: unknown): value is Product {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "number" &&
    "name" in value &&
    typeof value.name === "string" &&
    "price" in value &&
    typeof value.price === "number"
  );
}

export async function fetchProducts(signal?: AbortSignal): Promise<Product[]> {
  const data = await request("/api/products", { signal });
  if (!Array.isArray(data) || !data.every(isProduct)) {
    throw new Error("The server sent products in an unknown format");
  }
  return data;
}

export async function fetchProduct(id: number, signal?: AbortSignal): Promise<Product> {
  const data = await request(`/api/products/${id}`, { signal });
  if (!isProduct(data)) throw new Error("The server sent a product in an unknown format");
  return data;
}
```

`isProduct` is a type guard (Lesson 36). It checks at runtime, when TypeScript doesn't exist any more.

### Is this check really necessary?

There are three levels. Choose one consciously:

| Level | Code | Good for |
| --- | --- | --- |
| Trust | `(await request(url)) as Product[]` | Your own server, a small app |
| Check by hand | `isProduct` | One or two small types |
| A schema library | `productSchema.parse(data)` with Zod | Everything else |

Without a check, a changed field causes an error much later, for example `price.toFixed is not a function` in some component. With a check, the message says immediately where the problem is.

Lesson 44 showed Zod shortly, and Module 11 uses it in detail. To keep the next lessons short, they use the first level.

## Layer 3: the component

```tsx
// src/ProductList.tsx
import { useEffect, useState } from "react";
import NetworkLog from "./NetworkLog";
import { ApiError } from "./http";
import { fetchProduct, fetchProducts } from "./api";
import type { Product } from "./api";

type State =
  | { status: "loading" }
  | { status: "success"; products: Product[] }
  | { status: "error"; message: string };

function getMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.status >= 500 ? "The server has a problem. Please try later." : error.message;
  }
  if (error instanceof TypeError) return "No connection. Please check your internet.";
  return "Something went wrong.";
}

function Products() {
  const [state, setState] = useState<State>({ status: "loading" });
  const [note, setNote] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    fetchProducts(controller.signal)
      .then((products) => setState({ status: "success", products }))
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setState({ status: "error", message: getMessage(error) });
        }
      });

    return () => controller.abort();
  }, []);

  async function openMissingProduct() {
    try {
      await fetchProduct(99);
    } catch (error) {
      setNote(getMessage(error));
    }
  }

  if (state.status === "loading") return <p>Loading...</p>;
  if (state.status === "error") return <p role="alert">{state.message}</p>;

  return (
    <>
      <ul>
        {state.products.map((product) => (
          <li key={product.id}>
            {product.name}: €{product.price}
          </li>
        ))}
      </ul>
      <button onClick={openMissingProduct}>Open product 99</button> {note}
    </>
  );
}

function ProductList() {
  const [attempt, setAttempt] = useState(1);

  return (
    <>
      <Products key={attempt} />
      <button onClick={() => setAttempt(attempt + 1)}>Load again</button>
      <NetworkLog />
    </>
  );
}

export default ProductList;
```

<LiveDemo name="l93-1/ProductList" />

Press "Load again" very fast: the old requests are **cancelled**. Then check "No connection" and load again.

**What to notice:**

- `getMessage` translates technical errors into sentences for users. Nobody should read "TypeError: Failed to fetch".
- The type of a caught error is `unknown`, so we check it with `instanceof`.
- `AbortController` cancels the request when the component disappears (Lesson 61). A cancelled request is not an error for the user, so we ignore it.

## The address of the server

During development, the API may be at `http://localhost:8080`, and later at `https://api.example.com`. Don't write this into the code. Vite reads such values from files:

```text
# .env.development
VITE_API_URL=http://localhost:8080

# .env.production
VITE_API_URL=https://api.example.com
```

```ts
const baseUrl = import.meta.env.VITE_API_URL;
fetch(`${baseUrl}/api/products`);
```

- Only names that start with `VITE_` are visible in the app.
- Restart `npm run dev` after a change.
- **These values are not secret.** They are written into the JavaScript files, and every visitor can read them. A password or a private API key must stay on the server.

Lesson 102 shows a second way, the development proxy.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `fetch` in each component | One API layer |
| Showing `error.message` of every error | Translate it for users |
| `catch (error) { console.log(error) }` | The user sees nothing. Set a state |
| Secrets in `VITE_...` | Keep them on the server |
| `as Product[]` for data of a foreign API | Check it, because it can change at any time |

## Exercises

**Exercise 1.** Add `searchProducts(query: string)` to `api.ts`. The address is `/api/products?q=...`, and the text can contain special characters.

**Exercise 2.** What does the user see for each case? (a) Status 404 with the message "This product doesn't exist". (b) Status 503. (c) The WLAN is off.

**Exercise 3.** Why does `request` return `unknown` and not `any`?

## Solutions

**Exercise 1.**

```ts
export async function searchProducts(query: string): Promise<Product[]> {
  const params = new URLSearchParams({ q: query });
  return (await request(`/api/products?${params}`)) as Product[];
}
```

`URLSearchParams` encodes characters like `&` and spaces.

**Exercise 2.** (a) "This product doesn't exist". (b) "The server has a problem. Please try later." (c) "No connection. Please check your internet."

**Exercise 3.** `any` turns off all checks in every place that uses the result. `unknown` forces the next layer to check the data or to say clearly that it trusts it.
