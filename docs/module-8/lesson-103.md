# Lesson 103: Mini-project, a product manager

Module 8, Chapter 3. The goal is to connect routes, queries, mutations and tests in one small app.

## What we build

<LiveDemo name="l103-1/ManagerDemo" />

**Requirements**

1. A list of products with a search. The search text is in the address.
2. A page for each product, where it can be deleted.
3. A form for a new product. Errors from the server are shown.
4. Loading, "not found" and errors are handled everywhere.
5. Tests that don't need a real server.

## Plan

| Address | Component | Data |
| --- | --- | --- |
| `/products?q=lap` | `ProductsPage` | `productsQuery("lap")` |
| `/products/new` | `NewProductPage` | `useCreateProduct()` |
| `/products/:id` | `ProductPage` | `productQuery(id)`, `useDeleteProduct()` |

**The layers:**

```text
Pages          what the user sees
products.ts    queries and mutations: keys, cache
http.ts        requests, status codes, errors
```

## Step 1: requests

```ts
// src/http.ts
import { fetch } from "./server"; // remove this line to use the real fetch

export class ApiError extends Error {
  readonly status: number;
  readonly fieldErrors: Record<string, string>;

  constructor(status: number, message: string, fieldErrors: Record<string, string> = {}) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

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
    throw new ApiError(
      response.status,
      problem.message ?? `Request failed (${response.status})`,
      problem.errors,
    );
  }
  return response.status === 204 ? (undefined as T) : response.json();
}
```

## Step 2: queries and mutations

```ts
// src/products.ts
import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { request } from "./http";

export type Product = { id: number; name: string; price: number };
export type NewProduct = Omit<Product, "id">;

export const productsQuery = (q: string) =>
  queryOptions({
    queryKey: ["products", "list", { q }],
    queryFn: ({ signal }) =>
      request<Product[]>(`/api/products?${new URLSearchParams({ q })}`, { signal }),
  });

export const productQuery = (id: number) =>
  queryOptions({
    queryKey: ["products", "detail", id],
    queryFn: ({ signal }) => request<Product>(`/api/products/${id}`, { signal }),
  });

export function useCreateProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (product: NewProduct) =>
      request<Product>("/api/products", { method: "POST", body: product }),
    onSuccess: (product) => {
      queryClient.setQueryData(productQuery(product.id).queryKey, product);
      return queryClient.invalidateQueries({ queryKey: ["products", "list"] });
    },
  });
}

export function useDeleteProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => request<void>(`/api/products/${id}`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["products", "list"] }),
  });
}
```

**Two decisions:**

- The keys have a middle part, `"list"` or `"detail"`. After deleting, we refresh only the **lists**. If we also refreshed the detail page of the deleted product, the server would answer with 404.
- After creating, the server returns the complete product. We put it directly into the cache, so its page opens without loading.

## Step 3: the list

```tsx
// src/ProductsPage.tsx
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router";
import { productsQuery } from "./products";
import { useDebouncedValue } from "./useDebouncedValue";

function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get("q") ?? "";
  const { data, isPending, isError, isPlaceholderData, refetch } = useQuery({
    ...productsQuery(useDebouncedValue(q, 300)),
    placeholderData: keepPreviousData,
  });

  return (
    <>
      <label>
        Search{" "}
        <input
          defaultValue={q}
          onChange={(event) => {
            const text = event.target.value;
            setSearchParams(text === "" ? {} : { q: text }, { replace: true });
          }}
        />
      </label>
      {isPending && <p>Loading...</p>}
      {isError && (
        <p role="alert">
          The products could not be loaded. <button onClick={() => refetch()}>Try again</button>
        </p>
      )}
      {data && (
        <ul style={{ opacity: isPlaceholderData ? 0.5 : 1 }}>
          {data.map((product) => (
            <li key={product.id}>
              <Link to={`/products/${product.id}`}>{product.name}</Link>
            </li>
          ))}
          {data.length === 0 && <li>Nothing found</li>}
        </ul>
      )}
    </>
  );
}

export default ProductsPage;
```

```ts
// src/useDebouncedValue.ts
import { useEffect, useState } from "react";

export function useDebouncedValue<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}
```

The address changes with each letter, but the request waits until the user stops typing. `defaultValue` is explained in Lesson 87.

## Step 4: one product

```tsx
// src/ProductPage.tsx
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router";
import { ApiError } from "./http";
import { productQuery, useDeleteProduct } from "./products";

function ProductPage() {
  const id = Number(useParams().id);
  const navigate = useNavigate();
  const { data: product, isPending, error } = useQuery({
    ...productQuery(id),
    retry: (count, problem) => !(problem instanceof ApiError) && count < 3,
  });
  const deleteMutation = useDeleteProduct();

  if (isPending) return <p>Loading...</p>;
  if (!product) {
    const isMissing = error instanceof ApiError && error.status === 404;
    return (
      <p role="alert">
        {isMissing ? "This product doesn't exist." : "The product could not be loaded."}{" "}
        <Link to="/products">All products</Link>
      </p>
    );
  }

  function handleDelete() {
    deleteMutation.mutate(id, {
      onSuccess: () => navigate("/products", { replace: true }),
    });
  }

  return (
    <article>
      <h3>{product.name}</h3>
      <p>€{product.price}</p>
      <button disabled={deleteMutation.isPending} onClick={handleDelete}>
        {deleteMutation.isPending ? "Deleting..." : "Delete"}
      </button>
      {deleteMutation.isError && <p role="alert">{deleteMutation.error.message}</p>}
    </article>
  );
}

export default ProductPage;
```

## Step 5: the form

```tsx
// src/NewProductPage.tsx
import type { SubmitEvent } from "react";
import { useNavigate } from "react-router";
import { ApiError } from "./http";
import { useCreateProduct } from "./products";

function NewProductPage() {
  const navigate = useNavigate();
  const createMutation = useCreateProduct();
  const error = createMutation.error;
  const fieldErrors = error instanceof ApiError ? error.fieldErrors : {};

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    createMutation.mutate(
      { name: String(values.get("name")).trim(), price: Number(values.get("price")) },
      { onSuccess: (product) => navigate(`/products/${product.id}`, { replace: true }) },
    );
  }

  return (
    <form onSubmit={handleSubmit}>
      <h3>New product</h3>
      <label>
        Name <input name="name" aria-describedby="name-error" />
      </label>
      <p className="error" id="name-error">
        {fieldErrors.name}
      </p>
      <label>
        Price <input name="price" inputMode="decimal" aria-describedby="price-error" />
      </label>
      <p className="error" id="price-error">
        {fieldErrors.price}
      </p>
      <button disabled={createMutation.isPending}>
        {createMutation.isPending ? "Saving..." : "Save"}
      </button>
      {error && (
        <p role="alert">
          {error instanceof ApiError ? error.message : "No connection. Please try again."}
        </p>
      )}
    </form>
  );
}

export default NewProductPage;
```

The inputs are uncontrolled, so the text stays after an error without any extra code.

## Step 6: routes

```tsx
// src/App.tsx
import { Link, Navigate, Route, Routes } from "react-router";
import NewProductPage from "./NewProductPage";
import ProductPage from "./ProductPage";
import ProductsPage from "./ProductsPage";

function App() {
  return (
    <>
      <nav>
        <Link to="/products">Products</Link> <Link to="/products/new">New product</Link>
      </nav>
      <Routes>
        <Route path="/" element={<Navigate to="/products" replace />} />
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/products/new" element={<NewProductPage />} />
        <Route path="/products/:id" element={<ProductPage />} />
        <Route path="*" element={<p>This page doesn't exist.</p>} />
      </Routes>
    </>
  );
}

export default App;
```

In your project, `main.tsx` contains `QueryClientProvider` and `BrowserRouter`. The demo on this page uses:

```tsx
// src/ManagerDemo.tsx
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import App from "./App";
import DemoBrowser from "./DemoBrowser";
import NetworkLog from "./NetworkLog";

const queryClient = new QueryClient();

function ManagerDemo() {
  return (
    <QueryClientProvider client={queryClient}>
      <DemoBrowser>
        <App />
      </DemoBrowser>
      <NetworkLog />
    </QueryClientProvider>
  );
}

export default ManagerDemo;
```

## Step 7: tests without a server

A test must not depend on a real server: it could be slow, be offline, or contain other data. **Mock Service Worker** (MSW) catches the requests and answers them. Your code doesn't notice, so you test the real `http.ts` too.

```powershell
npm install --save-dev msw
```

**First remove the import of `./server` in `http.ts`.** MSW catches only the real `fetch`.

```tsx
// src/App.test.tsx
// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse, http } from "msw/http";
import { setupServer } from "msw/node";
import { MemoryRouter } from "react-router";
import { afterAll, afterEach, beforeAll, expect, it } from "vitest";
import App from "./App";

const laptop = { id: 1, name: "Laptop", price: 900 };

const server = setupServer(
  http.get("/api/products", () => HttpResponse.json([laptop])),
  http.get("/api/products/:id", ({ params }) =>
    params.id === "1"
      ? HttpResponse.json(laptop)
      : HttpResponse.json({ message: "Not found" }, { status: 404 }),
  ),
);

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
});
afterAll(() => server.close());

function openApp(address: string) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[address]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

it("shows the products", async () => {
  openApp("/products");

  expect(await screen.findByRole("link", { name: "Laptop" })).toBeDefined();
});

it("shows a message for an unknown product", async () => {
  openApp("/products/99");

  const alert = await screen.findByRole("alert");
  expect(alert.textContent).toContain("doesn't exist");
});

it("shows a message when the server is broken", async () => {
  server.use(http.get("/api/products", () => new HttpResponse(null, { status: 500 })));
  openApp("/products");

  const alert = await screen.findByRole("alert");
  expect(alert.textContent).toContain("could not be loaded");
});

it("shows the errors of the server next to the fields", async () => {
  server.use(
    http.post("/api/products", () =>
      HttpResponse.json(
        { message: "Please check your input", errors: { name: "Please enter a name" } },
        { status: 422 },
      ),
    ),
  );
  const user = userEvent.setup();
  openApp("/products/new");
  await user.click(screen.getByRole("button", { name: "Save" }));

  expect(await screen.findByText("Please enter a name")).toBeDefined();
});

it("sends the new product and opens its page", async () => {
  let sent: unknown;
  server.use(
    http.post("/api/products", async ({ request }) => {
      sent = await request.json();
      return HttpResponse.json({ id: 1, name: "Laptop", price: 900 }, { status: 201 });
    }),
  );
  const user = userEvent.setup();
  openApp("/products/new");
  await user.type(screen.getByLabelText("Name"), "Laptop");
  await user.type(screen.getByLabelText("Price"), "900");
  await user.click(screen.getByRole("button", { name: "Save" }));

  expect(await screen.findByRole("heading", { name: "Laptop" })).toBeDefined();
  expect(sent).toEqual({ name: "Laptop", price: 900 });
});
```

**What to notice:**

- `openApp` creates a **new `QueryClient` for each test**. With a shared one, a test would find the data of the previous test in the cache.
- `retry: false`, otherwise the test for the broken server would wait seven seconds.
- `server.use(...)` changes the answer for one test, and `resetHandlers` removes the change.
- `findBy...` waits until the element appears.
- `onUnhandledFrame: "error"` reports requests that you forgot.

MSW 3 is used here. In older tutorials, `http` is imported from `"msw"` and not from `"msw/http"`, and the option `onUnhandledFrame` has the name `onUnhandledRequest`.

## Improvements

1. **Easy:** show the price in the list.
2. **Medium:** a page `/products/:id/edit` with a form that sends a `PATCH`. In the practice server, product 2 refuses all changes. Is your message good?
3. **Medium:** load a product already when the mouse is over its link.
4. **Difficult:** delete optimistically. The product disappears at once, and comes back if the server refuses.
5. **Difficult:** connect the app with your own Spring Boot server and the Vite proxy.

## Chapter 3 review

**Key takeaways**

- A JWT can be read by everybody. The signature only proves who created it.
- The access token stays in memory, and the refresh token in an `HttpOnly` cookie.
- Several requests share one refresh.
- Repeat only what is safe to repeat, with growing pauses.
- CORS is solved on the server or with a proxy, never in React.

**Terminology**

| Term | Meaning |
| --- | --- |
| JWT | A signed text with information about the user |
| Refresh token | A long-lived proof, used only to get new access tokens |
| XSS | An attacker runs their own JavaScript in your page |
| CSRF | A foreign page uses the cookies of your user |
| Origin | Protocol, name and port of an address |
| CORS | The rules for requests between origins |
| Preflight | The question that the browser sends before some requests |
| Exponential backoff | Pauses that double after each attempt |

**Knowledge assessment**

1. Why is `localStorage` a bad place for tokens?
2. What happens if three requests get a 401 at the same time, and each one starts a refresh?
3. Why does a request work in Postman, but not in the browser?
4. Why does each test get a new `QueryClient`?

::: details Show the answers
1. Every script on the page can read it, also the script of an attacker.
2. Many servers accept a refresh token only once. The second refresh fails, and the user is logged out.
3. CORS is a rule of browsers. Postman doesn't check it.
4. So that data in the cache of one test can't influence the next one.
:::

## What is next?

Your apps can now talk to real servers, with a cache, a login and good error messages. The last lesson of this module is **Project 2**, a weather app with real data from a public API.
