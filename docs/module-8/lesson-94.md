# Lesson 94: Creating, changing and deleting data

Module 8, Chapter 1. The goal is to send data to a server and to handle everything that can go wrong.

## Reading and writing are different

| | Reading (`GET`) | Writing (`POST`, `PATCH`, `DELETE`) |
| --- | --- | --- |
| Starts | When the page appears | When the user does something |
| Where in the code | An effect, or a library | An **event handler** |
| Repeat it automatically? | Yes, no danger | No |
| After success | Show the data | Update the list, tell the user |

Don't write data in an effect. An effect runs because something is on the screen. A payment should run because someone clicked (Lesson 62).

## The API functions

We use `http.ts` from Lesson 93 and add three functions:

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
    const message = problem.message ?? `Request failed (${response.status})`;
    throw new ApiError(response.status, message, problem.errors);
  }
  if (response.status === 204) return undefined as T;
  return response.json();
}
```

This version is generic: `request<Product>(...)`. It is shorter to use, but remember that `T` is a **promise from you**, not a check. This is the "trust" level from Lesson 93.

```ts
// src/api.ts
import { request } from "./http";

export type Product = { id: number; name: string; price: number };
export type NewProduct = Omit<Product, "id">;

export const fetchProducts = (signal?: AbortSignal) =>
  request<Product[]>("/api/products", { signal });

export const createProduct = (product: NewProduct) =>
  request<Product>("/api/products", { method: "POST", body: product });

export const updateProduct = (id: number, changes: Partial<NewProduct>) =>
  request<Product>(`/api/products/${id}`, { method: "PATCH", body: changes });

export const deleteProduct = (id: number) =>
  request<void>(`/api/products/${id}`, { method: "DELETE" });
```

The types describe the rules well: a new product has no `id`, because the server creates it. A change contains only some of the fields, so it is `Partial` (Lesson 42).

## A form that talks to a server

```tsx
// src/NewProductForm.tsx
import { useState } from "react";
import type { SubmitEvent } from "react";
import { ApiError } from "./http";
import { createProduct } from "./api";
import type { Product } from "./api";

function NewProductForm({ onCreated }: { onCreated: (product: Product) => void }) {
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;

    setIsSaving(true);
    setError(null);
    try {
      const product = await createProduct({ name: name.trim(), price: Number(price) });
      onCreated(product);
      setName("");
      setPrice("");
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught
          : new ApiError(0, "No connection. Your input was not lost, please try again."),
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <label>
        Name <input value={name} onChange={(event) => setName(event.target.value)} />
      </label>
      <p className="error">{error?.fieldErrors.name}</p>
      <label>
        Price{" "}
        <input
          inputMode="decimal"
          value={price}
          onChange={(event) => setPrice(event.target.value)}
        />
      </label>
      <p className="error">{error?.fieldErrors.price}</p>
      <button disabled={isSaving}>{isSaving ? "Saving..." : "Add product"}</button>
      {error && <p role="alert">{error.message}</p>}
    </form>
  );
}

export default NewProductForm;
```

**The important decisions:**

1. **The button is disabled while saving.** This prevents a double `POST`. `if (isSaving) return` protects a second time, for example when the user presses Enter.
2. **The input stays after an error.** Fields are cleared only after success. Nothing makes users angrier than a lost form.
3. **`finally`** runs after success and after an error, so the button never stays disabled.
4. **Errors from the server** appear next to the field they belong to.

Check the input in the browser too (Lesson 55), because it is faster for the user. But the server has the last word. Only the server knows, for example, that a name is already taken.

## The list

```tsx
// src/ProductManager.tsx
import { useEffect, useState } from "react";
import NetworkLog from "./NetworkLog";
import NewProductForm from "./NewProductForm";
import { deleteProduct, fetchProducts } from "./api";
import type { Product } from "./api";

function ProductManager() {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetchProducts(controller.signal)
      .then(setProducts)
      .catch(() => {
        if (!controller.signal.aborted) setMessage("The products could not be loaded.");
      });
    return () => controller.abort();
  }, []);

  function handleCreated(product: Product) {
    setProducts((previous) => [...(previous ?? []), product]);
    setMessage(`${product.name} was added.`);
  }

  async function handleDelete(product: Product) {
    setDeletingId(product.id);
    try {
      await deleteProduct(product.id);
      setProducts((previous) => previous?.filter((item) => item.id !== product.id) ?? null);
      setMessage(`${product.name} was deleted.`);
    } catch {
      setMessage(`${product.name} could not be deleted.`);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <>
      {products === null ? (
        <p>Loading...</p>
      ) : (
        <ul>
          {products.map((product) => (
            <li key={product.id}>
              {product.name}: €{product.price}{" "}
              <button
                aria-label={`Delete ${product.name}`}
                disabled={deletingId === product.id}
                onClick={() => handleDelete(product)}
              >
                {deletingId === product.id ? "Deleting..." : "Delete"}
              </button>
            </li>
          ))}
        </ul>
      )}
      <p role="status">{message}</p>
      <NewProductForm onCreated={handleCreated} />
      <NetworkLog />
    </>
  );
}

export default ProductManager;
```

<LiveDemo name="l94-1/ProductManager" />

**Try this:** send an empty form. Add "Laptop" with any price. Add a product while "No connection" is checked, and try again after unchecking it.

`setProducts` uses the function form. While the request was running, the list may have changed, and `products` in the handler would be the old list (Lesson 52).

## After writing: how do I update the list?

| Way | How | Advantage | Disadvantage |
| --- | --- | --- | --- |
| Use the answer | Add the returned product to the state | Fast, no second request | You repeat rules of the server, such as sorting |
| Load again | Call `fetchProducts` once more | Always correct | One more request |
| Optimistic | Change the list **before** the answer | Feels immediate | You must undo it after an error |

The demo uses the first way. In Lesson 98, TanStack Query makes the second and third way easy.

## Sending a file

A file can't be sent as JSON. Use `FormData`, and **don't** set the `Content-Type` yourself. The browser adds it with some extra information:

```ts
async function uploadImage(file: File) {
  const form = new FormData();
  form.append("image", file);
  const response = await fetch("/api/images", { method: "POST", body: form });
  if (!response.ok) throw new Error("The upload failed");
}
```

## How much code is this?

Count what you had to write for one list and one form: loading, error, saving, deleting, cancelling, messages. And some things are still missing:

- Another component that shows the same products doesn't notice the change.
- The data becomes old if the user leaves the tab open for an hour.
- If the user comes back to this page, everything is loaded again.

Each page needs the same code. That is why almost every professional app uses a library for it, and Chapter 2 is about the most popular one. First, a short look at an alternative to `fetch`.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| The button can be clicked while saving | `disabled={isSaving}` |
| `setIsSaving(false)` only after success | `finally` |
| Clearing the form before the answer | Clear it after success |
| Changing the list before checking for errors | Wait for the answer, or undo the change |
| `Content-Type` for `FormData` | Leave it out |

## Exercises

**Exercise 1.** Write `handleRaisePrice(product)`: it increases the price by 10 with `updateProduct` and shows the new price in the list.

**Exercise 2.** What is wrong?

```tsx
async function handleSave() {
  setIsSaving(true);
  await createProduct(product);
  setIsSaving(false);
}
```

**Exercise 3.** Why is `NewProduct` an own type, and not simply `Product`?

## Solutions

**Exercise 1.**

```tsx
async function handleRaisePrice(product: Product) {
  try {
    const updated = await updateProduct(product.id, { price: product.price + 10 });
    setProducts((previous) =>
      previous?.map((item) => (item.id === updated.id ? updated : item)) ?? null,
    );
  } catch {
    setMessage("The price could not be changed.");
  }
}
```

**Exercise 2.** If `createProduct` throws an error, `setIsSaving(false)` never runs. The button stays disabled forever, and the user sees no message. Use `try`, `catch` and `finally`.

**Exercise 3.** Before saving, there is no `id`. With `Product`, you would have to invent one, or make `id` optional and check it everywhere.
