# Lesson 98: Mutations

Module 8, Chapter 2. The goal is to change data on the server and to keep the screen up to date.

## `useMutation`

A **mutation** is a request that changes something. `useQuery` runs by itself. `useMutation` gives you a function to start it:

```tsx
const createMutation = useMutation({
  mutationFn: (product: NewProduct) => createProduct(product),
});

createMutation.mutate({ name: "Lamp", price: 40 });
```

| Property | Meaning |
| --- | --- |
| `mutate(input)` | Start it |
| `isPending` | It is running. Use it for `disabled` |
| `isError`, `error` | It failed |
| `isSuccess`, `data` | It worked, and this is the answer |
| `reset()` | Forget the error or the success |

A mutation is **not** repeated automatically after an error, because a `POST` could create things twice.

## The problem after a change

A new product was saved on the server. But the cache still contains the old list. How does the list know?

You tell the library: "these data are old now." This is called **invalidation**:

```tsx
queryClient.invalidateQueries({ queryKey: ["products"] });
```

```text
invalidate ["products"]
├── ["products"]                 marked as old, and loaded again if it is on the screen
├── ["products", 1]              the same
├── ["products", { q: "de" }]    the same
└── ["orders"]                   not touched
```

All keys that **start** with `["products"]` are included. That is the reason for the order from general to special.

## A complete example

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
// src/products.ts
import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { request } from "./http";

export type Product = { id: number; name: string; price: number; liked: boolean };
export type NewProduct = Pick<Product, "name" | "price">;

export const productsQuery = queryOptions({
  queryKey: ["products"],
  queryFn: ({ signal }) => request<Product[]>("/api/products", { signal }),
});

export function useCreateProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (product: NewProduct) =>
      request<Product>("/api/products", { method: "POST", body: product }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["products"] }),
  });
}

export function useDeleteProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => request<void>(`/api/products/${id}`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["products"] }),
  });
}
```

```tsx
// src/ManageDemo.tsx
import type { SubmitEvent } from "react";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import NetworkLog from "./NetworkLog";
import { productsQuery, useCreateProduct, useDeleteProduct } from "./products";
import type { Product } from "./products";

const queryClient = new QueryClient();

function NewProductForm() {
  const createMutation = useCreateProduct();

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    createMutation.mutate(
      { name: String(values.get("name")).trim(), price: Number(values.get("price")) },
      { onSuccess: () => form.reset() },
    );
  }

  return (
    <form onSubmit={handleSubmit}>
      <input name="name" aria-label="Name" placeholder="Name" />
      <input name="price" aria-label="Price" placeholder="Price" size={6} />
      <button disabled={createMutation.isPending}>
        {createMutation.isPending ? "Saving..." : "Add"}
      </button>
      {createMutation.isError && <p role="alert">{createMutation.error.message}</p>}
    </form>
  );
}

function ProductRow({ product }: { product: Product }) {
  const deleteMutation = useDeleteProduct();

  return (
    <li>
      {product.name}: €{product.price}{" "}
      <button
        aria-label={`Delete ${product.name}`}
        disabled={deleteMutation.isPending}
        onClick={() => deleteMutation.mutate(product.id)}
      >
        {deleteMutation.isPending ? "Deleting..." : "Delete"}
      </button>
      {deleteMutation.isError && <span role="alert"> {deleteMutation.error.message}</span>}
    </li>
  );
}

function ProductList() {
  const { data, isPending, isError } = useQuery(productsQuery);
  if (isPending) return <p>Loading...</p>;
  if (isError) return <p role="alert">The products could not be loaded.</p>;
  return (
    <ul>
      {data.map((product) => (
        <ProductRow key={product.id} product={product} />
      ))}
    </ul>
  );
}

function ManageDemo() {
  return (
    <QueryClientProvider client={queryClient}>
      <ProductList />
      <NewProductForm />
      <NetworkLog />
    </QueryClientProvider>
  );
}

export default ManageDemo;
```

<LiveDemo name="l98-1/ManageDemo" />

Compare this with Lesson 94. The form knows **nothing** about the list, and there is no `onCreated`. Watch the log: after each `POST` or `DELETE`, one `GET` follows.

**Details:**

- `onSuccess` **returns** the promise of `invalidateQueries`. So `isPending` stays `true` until the new list has arrived, and "Saving..." disappears at the right moment.
- `onSuccess` exists in two places. In `useMutation` you write what must **always** happen (the cache). In `mutate` you write what belongs to **this component** (clearing the form). The second one doesn't run if the component has disappeared.
- Each row has its own mutation. So only the row that is being deleted shows "Deleting...".

`mutateAsync` also exists. It returns a promise, so you need your own `try/catch`. Prefer `mutate` if you don't need the result in the next line.

## Optimistic updates

A click on a heart should react **immediately**. With invalidation, the user waits for two requests. An **optimistic update** changes the screen first and corrects it if the server says no.

### The simple way

While the mutation is running, `variables` contains its input:

```tsx
const likeMutation = useMutation({ ... });
const isLiked = likeMutation.isPending ? likeMutation.variables : product.liked;
```

That is all, if only **one** component shows the value. After an error, `isPending` becomes `false`, and the old value is there again.

### The way through the cache

If several components show the value, change the cache:

```tsx
// src/LikeDemo.tsx
import {
  QueryClient,
  QueryClientProvider,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import NetworkLog from "./NetworkLog";
import { request } from "./http";
import { productsQuery } from "./products";
import type { Product } from "./products";

const queryClient = new QueryClient();

function useLikeProduct() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, liked }: { id: number; liked: boolean }) =>
      request<Product>(`/api/products/${id}`, { method: "PATCH", body: { liked } }),

    onMutate: async ({ id, liked }) => {
      await queryClient.cancelQueries({ queryKey: productsQuery.queryKey });
      const previous = queryClient.getQueryData(productsQuery.queryKey);
      queryClient.setQueryData(productsQuery.queryKey, (products) =>
        products?.map((item) => (item.id === id ? { ...item, liked } : item)),
      );
      return { previous };
    },

    onError: (_error, _variables, result) => {
      queryClient.setQueryData(productsQuery.queryKey, result?.previous);
    },

    onSettled: () => queryClient.invalidateQueries({ queryKey: productsQuery.queryKey }),
  });
}

function Products() {
  const { data = [] } = useQuery(productsQuery);
  const likeMutation = useLikeProduct();

  return (
    <>
      <p>Liked: {data.filter((product) => product.liked).length}</p>
      {data.map((product) => (
        <button
          key={product.id}
          aria-pressed={product.liked}
          onClick={() => likeMutation.mutate({ id: product.id, liked: !product.liked })}
        >
          {product.liked ? "♥" : "♡"} {product.name}
        </button>
      ))}
      {likeMutation.isError && <p role="alert">{likeMutation.error.message}</p>}
    </>
  );
}

function LikeDemo() {
  return (
    <QueryClientProvider client={queryClient}>
      <Products />
      <NetworkLog />
    </QueryClientProvider>
  );
}

export default LikeDemo;
```

<LiveDemo name="l98-2/LikeDemo" />

Click on the laptop: the heart changes at once. Then click on the **mouse**. The practice server always refuses this one, so the heart goes back and a message appears.

**The four steps:**

| Step | Why |
| --- | --- |
| `cancelQueries` | A running `GET` with old data must not overwrite our change |
| `getQueryData` | Remember the old list |
| `setQueryData` | Show the new state, with a **new** array and a new object |
| `onError`, `onSettled` | Go back after an error, and in both cases ask the server for the truth |

The value that `onMutate` returns arrives as the third argument in `onError`.

### When is it a good idea?

| Good | Not good |
| --- | --- |
| Like, mark as read, move a card | Payment, order, booking |
| It almost never fails | It often fails because of rules |
| Easy to undo | The user acts on the result |

For most forms, "Saving..." is honest and good enough.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| No invalidation | The list stays old |
| Invalidating `["product"]`, but the key is `["products"]` | Nothing happens, and there is no error. Keep keys in one place |
| `products.push(...)` in `setQueryData` | Return a new array |
| Optimistic, but without `onError` | The screen shows something that isn't true |

## Exercises

**Exercise 1.** Write `useRenameProduct()`. It sends a `PATCH` with a new name and refreshes all product data.

**Exercise 2.** A new order also changes the stock of the products. What do you invalidate?

**Exercise 3.** Optimistic or not? (a) Mark an email as read. (b) Book a flight. (c) Sort a to-do list by dragging.

## Solutions

**Exercise 1.**

```ts
export function useRenameProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, name }: { id: number; name: string }) =>
      request<Product>(`/api/products/${id}`, { method: "PATCH", body: { name } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["products"] }),
  });
}
```

`mutationFn` receives only **one** argument, so we use an object.

**Exercise 2.** Both:

```ts
onSuccess: () =>
  Promise.all([
    queryClient.invalidateQueries({ queryKey: ["orders"] }),
    queryClient.invalidateQueries({ queryKey: ["products"] }),
  ]),
```

**Exercise 3.** (a) Yes. (b) No, the seat may be gone. (c) Yes, waiting would feel broken.
