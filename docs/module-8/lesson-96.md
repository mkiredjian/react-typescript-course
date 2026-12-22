# Lesson 96: TanStack Query, loading data

Module 8, Chapter 2. The goal is to load data with a few lines, and to understand what the library does for you.

## Server data is different from state

A menu that is open belongs to your app. Only your code can change it. But a list of products belongs to the **server**:

| | UI state | Server data |
| --- | --- | --- |
| Who owns it? | Your app | The server |
| Can it be old? | No | Yes, someone else may change it |
| How do you read it? | Immediately | With a request that can fail |
| Tool | `useState` | A library for server data |

What you have on the screen is only a **copy**, a photo of the data at one moment. **TanStack Query** manages these copies: it loads, stores, shares and refreshes them. (The library was called React Query before, and many people still use this name.)

## Installation

```powershell
npm install @tanstack/react-query
```

The app needs one `QueryClient`, which contains the cache:

```tsx
// main.tsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import App from "./App";

const queryClient = new QueryClient();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>,
);
```

Create the client **outside** of components. Inside, each render would create a new and empty cache.

## `useQuery`

```tsx
const { data, isPending, isError } = useQuery({
  queryKey: ["products"],
  queryFn: fetchProducts,
});
```

Two things are needed:

- **`queryKey`**: the name of the data in the cache. It is an array.
- **`queryFn`**: a function that returns a promise. It must **throw an error** if something fails, and `request` from Lesson 93 does this.

### A complete example

```ts
// src/http.ts
import { fetch } from "./server"; // remove this line to use the real fetch

type Options = { method?: string; body?: unknown; signal?: AbortSignal };

export async function request<T>(url: string, options: Options = {}): Promise<T> {
  const { method = "GET", body, signal } = options;
  const response = await fetch(url, {
    method,
    signal,
    headers: body === undefined ? {} : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (!response.ok) {
    const problem = await response.json().catch(() => ({}));
    throw new Error(problem.message ?? `Request failed (${response.status})`);
  }
  return response.status === 204 ? (undefined as T) : response.json();
}
```

```ts
// src/useProducts.ts
import { useQuery } from "@tanstack/react-query";
import { request } from "./http";

export type Product = { id: number; name: string; price: number };

export function useProducts() {
  return useQuery({
    queryKey: ["products"],
    queryFn: ({ signal }) => request<Product[]>("/api/products", { signal }),
  });
}
```

```tsx
// src/QueryDemo.tsx
import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import NetworkLog from "./NetworkLog";
import { useProducts } from "./useProducts";

const queryClient = new QueryClient();

function ProductList() {
  const { data, isPending, isError, error, isFetching, refetch } = useProducts();

  if (isPending) return <p>Loading products...</p>;
  if (isError) return <p role="alert">{error.message}</p>;

  return (
    <>
      <ul>
        {data.map((product) => (
          <li key={product.id}>
            {product.name}: €{product.price}
          </li>
        ))}
      </ul>
      <button onClick={() => refetch()}>Refresh</button> {isFetching && "Checking..."}
    </>
  );
}

function ProductCount() {
  const { data } = useProducts();
  return <p>Number of products: {data?.length ?? "..."}</p>;
}

function QueryDemo() {
  const [isOpen, setIsOpen] = useState(true);

  return (
    <QueryClientProvider client={queryClient}>
      <ProductCount />
      <button onClick={() => setIsOpen(!isOpen)}>{isOpen ? "Hide" : "Show"} the list</button>
      {isOpen && <ProductList />}
      <NetworkLog />
    </QueryClientProvider>
  );
}

export default QueryDemo;
```

<LiveDemo name="l96-1/QueryDemo" />

**Look at the network log:**

1. Two components use the products, but there is only **one** request. They share the entry `["products"]`.
2. Hide the list and show it again. The products appear **immediately**, from the cache. In the background, a new request checks if they have changed ("Checking...").

There is no `useEffect`, no `AbortController`, and no state for loading and errors.

### What TypeScript knows

After `if (isPending)` and `if (isError)`, the type of `data` is `Product[]`, no longer `Product[] | undefined`. The result is a discriminated union (Lesson 37). `error` has the type `Error`.

## `isPending` or `isFetching`?

| Name | Meaning | What to show |
| --- | --- | --- |
| `isPending` | There is **no data** yet | A loading text or a placeholder |
| `isFetching` | A request is running, also in the background | A small sign, or nothing |

If you use `isFetching` for the large loading text, the list disappears with each background check. That flickers.

## What happens automatically

These are the defaults. They surprise many people, so it is good to know them:

| Default | Explanation |
| --- | --- |
| Data is "stale" immediately | It is shown from the cache, but checked again at the next chance |
| New check when a component appears | Like in the demo |
| New check when the user returns to the browser tab | The data may be hours old |
| New check when the internet comes back | |
| 3 more attempts after an error | With growing pauses: 1, 2 and 4 seconds |
| Unused data is deleted after 5 minutes | To save memory |

So if you see requests that you didn't expect, it is usually not a mistake. Lesson 97 shows how to control this.

**About the attempts:** check "No connection" in the demo and hide and show the list. The library tries again several times, and the old data stays on the screen. An error appears only when the last attempt has failed.

In this situation, `isError` is `true`, but `data` still contains the old products. If old data is better than a message, ask for `data` first:

```tsx
if (data) return <Products products={data} hasProblem={isError} />;
if (isError) return <p role="alert">{error.message}</p>;
return <p>Loading products...</p>;
```

## A custom hook for each kind of data

We wrote `useProducts` and didn't call `useQuery` in the components. This is recommended:

- The key is written only once. A typing mistake in a key creates a second entry in the cache.
- The components know nothing about addresses.
- If the source changes, you change one file.

## The DevTools

```powershell
npm install --save-dev @tanstack/react-query-devtools
```

```tsx
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";

<QueryClientProvider client={queryClient}>
  <App />
  <ReactQueryDevtools />
</QueryClientProvider>;
```

A small button appears in the corner. It opens a list of all entries in the cache with their state. In the finished app (`npm run build`), it isn't included.

## Loaders, effects or TanStack Query?

| | `useEffect` | Loader (Lesson 89) | TanStack Query |
| --- | --- | --- | --- |
| Cache | No | No | Yes |
| Shared between components | No | Per route | Yes |
| Refreshes old data | No | After an action | Yes |
| Extra package | No | No | Yes |

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `new QueryClient()` inside a component | Create it outside |
| `queryFn` doesn't throw for a 404 | Check `response.ok`. Otherwise the error is stored as data |
| `queryFn` returns `undefined` | It isn't allowed. Return `null` if there is nothing |
| Copying `data` into `useState` | The copy gets old. Use `data` directly |
| `isFetching` for the large loading text | `isPending` |

## Exercises

**Exercise 1.** Write `useBooks()` for `/api/books`. The answer has the type `{ items: Book[]; page: number; pageCount: number }`.

**Exercise 2.** Five components call `useProducts()` at the same time. How many requests are sent?

**Exercise 3.** What is wrong?

```tsx
const { data } = useProducts();
const [products, setProducts] = useState(data);
```

## Solutions

**Exercise 1.**

```ts
type Book = { id: number; title: string };
type BookPage = { items: Book[]; page: number; pageCount: number };

export function useBooks() {
  return useQuery({
    queryKey: ["books"],
    queryFn: ({ signal }) => request<BookPage>("/api/books", { signal }),
  });
}
```

**Exercise 2.** One. They use the same key.

**Exercise 3.** At the first render, `data` is `undefined`, and `useState` uses its start value only once. So `products` stays `undefined` forever. Use `data` directly.
