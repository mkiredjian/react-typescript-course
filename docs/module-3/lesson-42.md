# Lesson 42: Utility types

Module 3, Chapter 4. The goal is to change existing types with TypeScript's built-in tools, instead of copying them.

## Overview

All examples start from one type:

```ts
type Product = {
  id: number;
  name: string;
  price: number;
  description?: string;
};
```

| Utility | What it does | Typical use |
| --- | --- | --- |
| `Partial<T>` | Makes every property optional | Updating some fields |
| `Required<T>` | Makes every property required | After default values are added |
| `Readonly<T>` | Makes every property read-only | Protecting state |
| `Pick<T, K>` | Keeps only some properties | A small preview card |
| `Omit<T, K>` | Removes some properties | A new object without an id |
| `Record<K, V>` | Creates an object type from keys and a value | Lookup tables |
| `Exclude<U, X>` | Removes members from a union | A smaller union |
| `Extract<U, X>` | Keeps only matching members of a union | A smaller union |

These utilities exist only as types. They change nothing in your data.

## `Partial`: everything is optional

```ts
type Product = { id: number; name: string; price: number };

function updateProduct(product: Product, changes: Partial<Product>): Product {
  return { ...product, ...changes };
}

const laptop: Product = { id: 1, name: "Laptop", price: 900 };

console.log(updateProduct(laptop, { price: 850 }));
```

Expected output:

```text
{ id: 1, name: 'Laptop', price: 850 }
```

You can send one change or several, but not a property that doesn't exist. This matches a `PATCH` request.

## `Required`: nothing is optional

```ts
type Options = { pageSize?: number; sortBy?: string };

function prepare(options: Options): Required<Options> {
  return { pageSize: 10, sortBy: "name", ...options };
}

const ready = prepare({ pageSize: 25 });

console.log(ready.pageSize.toFixed(0), ready.sortBy.toUpperCase());
```

Expected output:

```text
25 NAME
```

After the default values are added, you no longer need `?.`.

## `Pick` and `Omit`: choose the properties

```ts
type Product = { id: number; name: string; price: number; internalCode: string };

type ProductPreview = Pick<Product, "name" | "price">;
type NewProduct = Omit<Product, "id">;

const preview: ProductPreview = { name: "Mouse", price: 20 };
const newProduct: NewProduct = { name: "Desk", price: 300, internalCode: "D1" };

console.log(preview.name, newProduct.internalCode);
```

Expected output:

```text
Mouse D1
```

- `Pick` lists what you **keep**.
- `Omit` lists what you **remove**.

`Omit<Product, "id">` is very common. Before you save a new product, the server hasn't given it an id yet.

**A weakness of `Omit`:** it doesn't warn you about keys that don't exist. `Omit<Product, "idd">` removes nothing, without an error. `Pick` does check.

## `Record`: a lookup table

```ts
type Status = "new" | "paid" | "shipped";

const statusLabels: Record<Status, string> = {
  new: "New order",
  paid: "Payment received",
  shipped: "On its way",
};

console.log(statusLabels.paid);
```

Expected output:

```text
Payment received
```

With a union as the key, TypeScript checks that you handle **every** value:

```ts
type Status = "new" | "paid" | "shipped";

const statusLabels: Record<Status, string> = {
  new: "New order",
  paid: "Payment received",
};
```

TypeScript reports:

```text
error TS2741: Property 'shipped' is missing in type '{ new: string; paid: string; }' but required in type 'Record<Status, string>'.
```

This is often cleaner than a long `switch`.

## `Exclude` and `Extract`: for unions

`Pick` and `Omit` work on **objects**. `Exclude` and `Extract` work on **unions**:

```ts
type Status = "draft" | "published" | "archived" | "deleted";

type VisibleStatus = Exclude<Status, "deleted" | "archived">;
type OldStatus = Extract<Status, "archived" | "deleted">;

const visible: VisibleStatus = "published";
const old: OldStatus = "archived";

console.log(visible, old);
```

Expected output:

```text
published archived
```

- `VisibleStatus` is `"draft" | "published"`.
- `OldStatus` is `"archived" | "deleted"`.

A related one is `NonNullable<T>`, which removes `null` and `undefined`.

## Types of functions

| Utility | Result |
| --- | --- |
| `ReturnType<typeof fn>` | What the function returns |
| `Parameters<typeof fn>` | A tuple of its parameters |
| `Awaited<Promise<User>>` | What is inside a promise: `User` |

```ts
function createCart() {
  return { items: ["Mouse"], total: 20 };
}

type Cart = ReturnType<typeof createCart>;

const cart: Cart = { items: [], total: 0 };

console.log(cart.total);
```

Expected output:

```text
0
```

## Combining them

```ts
type Product = { id: number; name: string; price: number; stock: number };

type ProductUpdate = Pick<Product, "id"> & Partial<Omit<Product, "id">>;

const update: ProductUpdate = { id: 1, price: 15 };

console.log(update);
```

Expected output:

```text
{ id: 1, price: 15 }
```

"The id is required, and everything else is optional." If you need more than two or three steps, a normal type is easier to read.

## How you will use this in React

```tsx
type ProductFormProps = {
  initialValues?: Partial<Product>;
  onSubmit: (values: Omit<Product, "id">) => void;
};
```

One `Product` type describes the list, the form and the update. When you add a property to `Product`, TypeScript shows you every place that must change.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| Using `Partial` for data that must be complete | You lose the check for missing properties |
| `Exclude<Product, "id">` to remove a property | Use `Omit` for objects |
| Expecting `Readonly` or `Partial` to be deep | They change only the first level |

## Exercises

Use `type User = { id: number; name: string; email: string; password: string }`.

1. Write the type for a public profile without the password.
2. Write the type for a login form with only the email and password.
3. Write the type for updating a user, where the id can't be changed.
4. Create a `Record` with a price for each size: `"S" | "M" | "L"`.

## Solutions

```ts
type User = { id: number; name: string; email: string; password: string };

type PublicUser = Omit<User, "password">;
type LoginForm = Pick<User, "email" | "password">;
type UserUpdate = Partial<Omit<User, "id">>;

const prices: Record<"S" | "M" | "L", number> = { S: 10, M: 12, L: 14 };

const publicUser: PublicUser = { id: 1, name: "Anna", email: "anna@example.com" };
const login: LoginForm = { email: "anna@example.com", password: "example" };
const change: UserUpdate = { name: "Maria" };

console.log(Object.keys(publicUser).length, Object.keys(login).length, change.name, prices.M);
```

Expected output:

```text
3 2 Maria 12
```

**An important warning:** `PublicUser` only *describes* an object without a password. If the real object still contains one, it is still there. Remove it with rest destructuring, as in Lesson 21, or better, never send it from the server.
