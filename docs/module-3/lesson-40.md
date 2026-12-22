# Lesson 40: Generic types

Module 3, Chapter 3. The goal is to create reusable type "templates", such as one description for every API answer. This lesson also reviews Chapter 3.

## A type with a gap

An API sends many kinds of data in the same packaging:

```ts
type UserResponse = { data: { name: string }; status: number };
type ProductResponse = { data: { price: number }; status: number };
```

Only `data` is different. A **generic type** leaves a gap for it:

```ts
type ApiResponse<T> = {
  data: T;
  status: number;
};

type User = { name: string };

const userResponse: ApiResponse<User> = {
  data: { name: "Anna" },
  status: 200,
};

const pricesResponse: ApiResponse<number[]> = {
  data: [20, 900],
  status: 200,
};

console.log(userResponse.data.name, pricesResponse.data.length);
```

Expected output:

```text
Anna 2
```

`ApiResponse<User>` means "an API response that contains a `User`". You already know generic types: `Array<string>`, `Promise<User>` and `Record<string, number>`.

It works in the same way with an interface: `interface ApiResponse<T> { data: T; status: number }`.

## A page of results

This type appears in almost every business application:

```ts
type Page<T> = {
  items: T[];
  page: number;
  totalPages: number;
};

function describePage<T>(result: Page<T>): string {
  return `${result.items.length} items, page ${result.page} of ${result.totalPages}`;
}

console.log(describePage({ items: ["a", "b"], page: 1, totalPages: 5 }));
```

Expected output:

```text
2 items, page 1 of 5
```

If you use Spring Data, this is the same idea as `Page<T>`.

## Combining it with a discriminated union

Now we join the last lessons into one very useful type:

```ts
type RequestState<T> =
  | { status: "loading" }
  | { status: "success"; data: T }
  | { status: "error"; message: string };

type User = { name: string };

const users: RequestState<User[]> = {
  status: "success",
  data: [{ name: "Anna" }],
};

const price: RequestState<number> = { status: "error", message: "Not found" };

console.log(users.status, price.status);
```

Expected output:

```text
success error
```

You describe the three states once and use them for users, products and everything else.

## Default types

```ts
type ApiError<TDetails = string> = {
  code: number;
  details: TDetails;
};

const simple: ApiError = { code: 404, details: "Not found" };
const complex: ApiError<string[]> = { code: 400, details: ["Name is empty", "Price is too low"] };

console.log(simple.details, complex.details.length);
```

Expected output:

```text
Not found 2
```

If you don't write a type, `string` is used.

## Constraints in types

```ts
type Entity = { id: number };

type Table<T extends Entity> = {
  rows: T[];
  selectedId: number | null;
};

const table: Table<{ name: string }> = { rows: [], selectedId: null };
```

TypeScript reports:

```text
error TS2741: Property 'id' is missing in type '{ name: string; }' but required in type 'Entity'.
```

The table selects rows by their id, so every row must have one.

## Names for type parameters

| Name | Usual meaning |
| --- | --- |
| `T` | Any type |
| `K`, `V` | Key and value |
| `TItem`, `TData`, `TError` | Descriptive names, better when there are several |

## How you will use this in React

**A list component for any data:**

```tsx
// src/List.tsx
import type { ReactNode } from "react";

type ListProps<T> = {
  items: T[];
  getKey: (item: T) => string | number;
  renderItem: (item: T) => ReactNode;
};

function List<T>({ items, getKey, renderItem }: ListProps<T>) {
  return (
    <ul>
      {items.map((item) => (
        <li key={getKey(item)}>{renderItem(item)}</li>
      ))}
    </ul>
  );
}

export default List;
```

- `T` is the type of one item. The component doesn't need to know what it is.
- `getKey` and `renderItem` receive items of exactly this type.
- `ReactNode` means "anything that React can show". Module 4 explains it.
- `import type` imports only a type, so nothing of it remains in the JavaScript. Vite projects require this form for types.

```tsx
<List items={users} getKey={(user) => user.id} renderItem={(user) => user.name} />
```

TypeScript infers `T` from `users`, so `user.name` is fully checked.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `const r: ApiResponse = ...` without a type | Write `ApiResponse<User>`, or give the parameter a default |
| Copying a type and changing one property | Make that property a type parameter |
| More than three type parameters | The type probably does too much. Split it. |

## Exercises

**Exercise 1 (coding).** Write a type `Result<T>`: either `{ ok: true; value: T }` or `{ ok: false; error: string }`.

**Exercise 2 (coding).** Write `parseNumber(text: string): Result<number>`.

**Exercise 3 (coding).** Write a type `FormField<T>` with a value, an optional error and `isTouched`.

## Solutions

**Exercises 1 and 2**

```ts
type Result<T> = { ok: true; value: T } | { ok: false; error: string };

function parseNumber(text: string): Result<number> {
  const value = Number(text);
  if (text.trim() === "" || Number.isNaN(value)) {
    return { ok: false, error: `"${text}" is not a number` };
  }
  return { ok: true, value };
}

for (const text of ["42", "abc"]) {
  const result = parseNumber(text);
  console.log(result.ok ? result.value + 1 : result.error);
}
```

Expected output:

```text
43
"abc" is not a number
```

The caller must check `ok` before using `value`. An error is now part of the type, so nobody can forget it. We also check for empty text, because `Number("")` is 0.

**Exercise 3**

```ts
type FormField<T> = {
  value: T;
  error?: string;
  isTouched: boolean;
};

const age: FormField<number> = { value: 31, isTouched: false };

console.log(age.value);
```

Expected output:

```text
31
```

## Chapter 3 review

**Key takeaways**

- Write types for parameters, and return types for important functions.
- Describe callbacks as `(value: string) => void`, never as `Function`.
- A type parameter is a placeholder for a type.
- `extends` limits which types are allowed.

**Terminology**

| Term | Meaning |
| --- | --- |
| Return type | The type of a function's result |
| Function type | The description of a function, such as `() => void` |
| Generic | A function or type with a type parameter |
| Constraint | A condition for a type parameter |

**Knowledge assessment**

1. Why is `any[]` worse than `T[]` in `getFirst`?
2. When should you write `useState<User | null>(null)` instead of `useState(null)`?
3. What does `T extends { id: number }` mean?
4. When is a type parameter unnecessary?

::: details Show the answers
1. `any` loses the type of the result, and `T` keeps it.
2. When a user will be stored later. TypeScript can't infer that from `null`.
3. Any type is allowed, as long as it has a numeric `id`.
4. When it appears only once.
:::
