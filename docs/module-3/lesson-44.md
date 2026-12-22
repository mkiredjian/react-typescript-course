# Lesson 44: Async functions and API types

Module 3, Chapter 5. The goal is to load data with correct types, and to check that the server really sent what you expect. This lesson completes Module 3.

## The type of an async function

An `async` function always returns a promise. Its type is `Promise<T>`, where `T` is the value inside:

```ts
async function getPrice(): Promise<number> {
  return 900;
}

const promise = getPrice();
const price = await promise;

console.log(promise instanceof Promise, price + 1);
```

Expected output:

```text
true 901
```

| Expression | Type |
| --- | --- |
| `getPrice()` | `Promise<number>` |
| `await getPrice()` | `number` |

If you forget `await`, TypeScript finds it:

```ts
async function getPrice(): Promise<number> {
  return 900;
}

const total = getPrice() + 10;
```

TypeScript reports:

```text
error TS2365: Operator '+' cannot be applied to types 'Promise<number>' and '10'.
```

In plain JavaScript, this gave us `[object Promise]10` without any warning.

An async function that returns nothing has the type `Promise<void>`.

## Loading typed data

```ts
type User = {
  id: number;
  name: string;
};

async function getUser(id: number): Promise<User> {
  const response = await fetch(`https://jsonplaceholder.typicode.com/users/${id}`);

  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }

  return response.json();
}

const user = await getUser(1);
console.log(user.name);
```

Expected output:

```text
Leanne Graham
```

**Line by line:**

1. `User` describes the properties that we need. The server sends more, and that is fine.
2. `Promise<User>` tells callers what they will receive.
3. `response.json()` has the type `Promise<any>`, so TypeScript accepts it as a `User`.

## The hidden danger

Look at point 3 again. **Nobody checked the data.** We told TypeScript that it is a `User`, and it believed us. If the server changes `name` to `fullName`, there is no type error. The app shows nothing, or crashes far away from the real cause.

There are three levels of safety:

| Level | How | Good for |
| --- | --- | --- |
| 1. Trust | `return response.json()` | Your own backend, small projects |
| 2. A type guard | `if (!isUser(data)) throw ...` | A few simple types |
| 3. A schema library | Zod | Larger projects and foreign APIs |

### Level 2: check it yourself

```ts
type User = { id: number; name: string };

function isUser(value: unknown): value is User {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "number" &&
    "name" in value &&
    typeof value.name === "string"
  );
}

function parseUser(text: string): User {
  const data: unknown = JSON.parse(text);
  if (!isUser(data)) {
    throw new Error("The server sent unexpected data");
  }
  return data;
}

console.log(parseUser('{"id":1,"name":"Anna"}').name);

try {
  parseUser('{"id":1,"fullName":"Anna"}');
} catch (error) {
  console.log(error instanceof Error ? error.message : "Unknown error");
}
```

Expected output:

```text
Anna
The server sent unexpected data
```

The important detail is `const data: unknown`. It changes the dangerous `any` into the safe `unknown`, so TypeScript forces us to check.

### Level 3: a short look at Zod

```ts
import { z } from "zod";

const UserSchema = z.object({
  id: z.number(),
  name: z.string(),
});

type User = z.infer<typeof UserSchema>;

const user = UserSchema.parse(await response.json());
```

You describe the data once. Zod checks it while the program runs, and `z.infer` creates the type from the same description. Module 11 teaches it in full.

## A reusable function

```ts
async function getJson<T>(url: string): Promise<T> {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }

  return response.json();
}

type Todo = { id: number; title: string };

const todo = await getJson<Todo>("https://jsonplaceholder.typicode.com/todos/1");
console.log(todo.title.length > 0);
```

Expected output:

```text
true
```

This is convenient and very common, but be honest about what it does: `getJson<Todo>` is still level 1. `T` is a promise from you, not a check.

## API types and app types

Servers often use other names and formats than you want in your app. Convert the data in **one** place:

```ts
type ApiProduct = {
  product_id: number;
  product_name: string;
  created_at: string;
};

type Product = {
  id: number;
  name: string;
  createdAt: Date;
};

function toProduct(api: ApiProduct): Product {
  return {
    id: api.product_id,
    name: api.product_name,
    createdAt: new Date(api.created_at),
  };
}

const product = toProduct({
  product_id: 7,
  product_name: "Mouse",
  created_at: "2026-12-22T10:00:00Z",
});

console.log(product.name, product.createdAt.getUTCFullYear());
```

Expected output:

```text
Mouse 2026
```

If the backend changes, you change only `toProduct`. This is the same idea as a DTO and a mapper in a Spring Boot application.

**JSON has no dates.** A date always arrives as text. If you write `createdAt: Date` in the API type, TypeScript believes you, and `createdAt.getFullYear()` crashes.

## Several requests

```ts
const load = async <T,>(value: T): Promise<T> => value;

const [name, prices] = await Promise.all([load("Anna"), load([20, 900])]);

console.log(name.toUpperCase(), prices.length);
```

Expected output:

```text
ANNA 2
```

TypeScript knows the type of each result, in the right order.

## How you will use this in React

```tsx
const [state, setState] = useState<RequestState<User[]>>({ status: "loading" });
```

This one line uses almost everything from Module 3: a generic hook, a generic type, a discriminated union and an array type.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `async function f(): User` | Write `Promise<User>` |
| `createdAt: Date` in an API type | It is a `string`. Convert it. |
| Believing that `Promise<User>` checks the data | It only describes your expectation |

## Exercises

**Exercise 1.** What is the type of `a` and `b`?

```ts
async function getNames(): Promise<string[]> {
  return ["Anna"];
}
const a = getNames();
const b = await getNames();
```

**Exercise 2 (coding).** An API sends `{ "user_name": "anna", "is_active": 1 }`. Write the API type, the app type `{ name: string; isActive: boolean }` and the mapper.

**Exercise 3 (coding).** Write `safeLoad<T>(load: () => Promise<T>)`. It returns a `Result<T>` from Lesson 40 and never throws.

## Solutions

**Exercise 1.** `a` is `Promise<string[]>`, and `b` is `string[]`.

**Exercise 2**

```ts
type ApiUser = { user_name: string; is_active: 0 | 1 };
type User = { name: string; isActive: boolean };

const toUser = (api: ApiUser): User => ({
  name: api.user_name,
  isActive: api.is_active === 1,
});

console.log(toUser({ user_name: "anna", is_active: 1 }));
```

Expected output:

```text
{ name: 'anna', isActive: true }
```

**Exercise 3**

```ts
type Result<T> = { ok: true; value: T } | { ok: false; error: string };

async function safeLoad<T>(load: () => Promise<T>): Promise<Result<T>> {
  try {
    return { ok: true, value: await load() };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

const good = await safeLoad(async () => 42);
const bad = await safeLoad(async () => {
  throw new Error("No connection");
});

console.log(good.ok ? good.value : good.error);
console.log(bad.ok ? "Success" : bad.error);
```

Expected output:

```text
42
No connection
```

## Chapter 5 review

**Key takeaways**

- An async function returns `Promise<T>`, and `await` gives you `T`.
- Types describe API data, but they don't check it.
- Treat outside data as `unknown`, then validate it.
- Convert API data into your own shape in one place.

**Terminology**

| Term | Meaning |
| --- | --- |
| `Promise<T>` | A promise for a value of type `T` |
| Runtime validation | Checking data while the program runs |
| Schema | A description that a library can check |
| Mapper | A function that converts one shape into another |

**Knowledge assessment**

1. What does TypeScript check about the result of `response.json()`?
2. Why is `created_at: Date` wrong in an API type?
3. What is the advantage of a mapper?

::: details Show the answers
1. Nothing. Its type is `any`.
2. JSON has no dates, so the value is text.
3. A change in the API affects only one place in your code.
:::

## Mini-project: a typed shopping cart

Build the logic of a shopping cart in `cart.ts`. There is no React yet.

1. A type for a cart item with a product id, name, price and quantity.
2. A discriminated union with the actions `added`, `quantityChanged`, `removed` and `cleared`.
3. A pure function `updateCart(cart, action)`. Adding a product that is already in the cart increases its quantity.
4. A function `getTotal(cart)`.
5. A check that finds forgotten actions.

Try it first. It uses most of this module.

::: details Show the solution
```ts
type CartItem = {
  productId: number;
  name: string;
  price: number;
  quantity: number;
};

type CartAction =
  | { type: "added"; product: Omit<CartItem, "quantity"> }
  | { type: "quantityChanged"; productId: number; quantity: number }
  | { type: "removed"; productId: number }
  | { type: "cleared" };

function updateCart(cart: readonly CartItem[], action: CartAction): readonly CartItem[] {
  switch (action.type) {
    case "added": {
      const { product } = action;
      const exists = cart.some((item) => item.productId === product.productId);

      if (!exists) return [...cart, { ...product, quantity: 1 }];

      return cart.map((item) =>
        item.productId === product.productId
          ? { ...item, quantity: item.quantity + 1 }
          : item,
      );
    }
    case "quantityChanged":
      return cart.map((item) =>
        item.productId === action.productId
          ? { ...item, quantity: action.quantity }
          : item,
      );
    case "removed":
      return cart.filter((item) => item.productId !== action.productId);
    case "cleared":
      return [];
    default: {
      const missing: never = action;
      return missing;
    }
  }
}

function getTotal(cart: readonly CartItem[]): number {
  return cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
}

const mouse = { productId: 1, name: "Mouse", price: 20 };
const desk = { productId: 2, name: "Desk", price: 300 };

const actions: CartAction[] = [
  { type: "added", product: mouse },
  { type: "added", product: mouse },
  { type: "added", product: desk },
  { type: "quantityChanged", productId: 2, quantity: 2 },
];

const cart = actions.reduce<readonly CartItem[]>(updateCart, []);

console.log(cart.map((item) => `${item.quantity} x ${item.name}`));
console.log(getTotal(cart));
console.log(getTotal(updateCart(cart, { type: "removed", productId: 2 })));
```

Expected output:

```text
[ '2 x Mouse', '2 x Desk' ]
640
40
```

`readonly CartItem[]` prevents accidental mutation. In Module 5, you will give this same function to `useReducer`, and it becomes the state of a real React app.
:::

## Module 3 is complete

You can now describe data, functions and states precisely. In Module 4, we finally build with React, and every component will use what you learned here.
