# Lesson 41: keyof, typeof and indexed access

Module 3, Chapter 4. The goal is to create types from things that already exist, so that you never write the same information twice.

## Why?

Imagine a type `Product` and a separate list of its property names for sorting: `"name" | "price"`. If somebody adds a property, they must remember to change both places. It is better to **derive** the second from the first.

## `keyof`: the keys of a type

```ts
type Product = {
  id: number;
  name: string;
  price: number;
};

type ProductKey = keyof Product;

const key: ProductKey = "price";

console.log(key);
```

Expected output:

```text
price
```

`keyof Product` is `"id" | "name" | "price"`. A wrong key is an error:

```ts
type Product = { id: number; name: string; price: number };

const key: keyof Product = "color";
```

TypeScript reports:

```text
error TS2322: Type '"color"' is not assignable to type 'keyof Product'.
```

## `typeof`: the type of a value

You know `typeof` from JavaScript. In a **type position**, it does something different: it takes the type of an existing variable.

```ts
const defaultSettings = {
  theme: "dark",
  fontSize: 16,
  showTips: true,
};

type Settings = typeof defaultSettings;

const mySettings: Settings = { theme: "light", fontSize: 14, showTips: false };

console.log(mySettings.fontSize);
```

Expected output:

```text
14
```

`Settings` is `{ theme: string; fontSize: number; showTips: boolean }`. You wrote the object once, and the type follows it.

| Where | `typeof x` gives |
| --- | --- |
| In normal code: `if (typeof x === "string")` | A text, while the program runs |
| In a type: `type A = typeof x` | A type, while you write |

## Using both together

```ts
const prices = { laptop: 900, mouse: 20, desk: 300 };

type ProductName = keyof typeof prices;

function getPrice(name: ProductName): number {
  return prices[name];
}

console.log(getPrice("mouse"));
```

Expected output:

```text
20
```

Read `keyof typeof prices` from right to left: take the value `prices`, get its type, then get the keys. The result is `"laptop" | "mouse" | "desk"`. `getPrice("chair")` is an error.

## Indexed access: the type of one property

```ts
type User = {
  id: number;
  name: string;
  address: { city: string; zip: string };
  roles: ("admin" | "editor")[];
};

type UserId = User["id"];
type Address = User["address"];
type City = User["address"]["city"];
type Role = User["roles"][number];

const role: Role = "admin";
const address: Address = { city: "Yerevan", zip: "0001" };

console.log(role, address.city);
```

Expected output:

```text
admin Yerevan
```

- `User["id"]` is the type of the property `id`, here `number`. It looks like reading a value, but it works with types.
- `[number]` on an array type gives the type of one element.

This helps when a library or an API type contains a part that has no name of its own.

## A safe function for sorting

Now we combine all of this with a generic:

```ts
function sortBy<T, K extends keyof T>(items: T[], key: K): T[] {
  return items.toSorted((a, b) => (a[key] < b[key] ? -1 : a[key] > b[key] ? 1 : 0));
}

const products = [
  { name: "Laptop", price: 900 },
  { name: "Desk", price: 300 },
];

console.log(sortBy(products, "price").map((p) => p.name));
console.log(sortBy(products, "name").map((p) => p.name));
```

Expected output:

```text
[ 'Desk', 'Laptop' ]
[ 'Desk', 'Laptop' ]
```

`K extends keyof T` means: "`K` is one of the keys of `T`." So `sortBy(products, "color")` is an error, for any kind of list.

A simpler function shows how TypeScript finds the exact type of the result:

```ts
function getValue<T, K extends keyof T>(item: T, key: K): T[K] {
  return item[key];
}

const product = { name: "Laptop", price: 900 };

console.log(getValue(product, "name").toUpperCase());
console.log(getValue(product, "price").toFixed(2));
```

Expected output:

```text
LAPTOP
900.00
```

For `"name"` the result is a `string`, and for `"price"` it is a `number`.

## Back to the difficult line

In Lesson 34 you saw this:

```ts
const ORDER_STATUS = { New: "NEW", Paid: "PAID" } as const;

type OrderStatus = (typeof ORDER_STATUS)[keyof typeof ORDER_STATUS];

const status: OrderStatus = "PAID";
console.log(status);
```

Expected output:

```text
PAID
```

Now you can read it:

1. `typeof ORDER_STATUS` is `{ readonly New: "NEW"; readonly Paid: "PAID" }`.
2. `keyof` of that is `"New" | "Paid"`.
3. The indexed access gives the values: `"NEW" | "PAID"`.

## How you will use this in React

**One change handler for a whole form:**

```tsx
type FormData = { name: string; email: string };

const [form, setForm] = useState<FormData>({ name: "", email: "" });

function updateField(field: keyof FormData, value: string) {
  setForm({ ...form, [field]: value });
}
```

`[field]: value` uses the content of the variable `field` as the key. `updateField("emial", "...")` is an error.

**The props of another component:** `ComponentProps<typeof Button>` gives you all props of `Button`, even when they are not exported.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `keyof prices` for a variable | `keyof` needs a type. Write `keyof typeof prices`. |
| `User.id` as a type | Use brackets: `User["id"]` |
| `Object.keys(product)` is expected to be `(keyof Product)[]` | TypeScript says `string[]`, because an object may have more keys while the program runs |

## Exercises

**Exercise 1.** What is each type?

```ts
const sizes = { small: 10, large: 20 };
type A = typeof sizes;
type B = keyof typeof sizes;
type C = (typeof sizes)["small"];
```

**Exercise 2 (coding).** Write `getValues(items, key)`. It returns the values of one property for all items, with the correct type.

**Exercise 3 (coding).** `const LABELS = { en: "Hello", fr: "Bonjour" }`. Write `getLabel(language)`, which accepts only existing languages.

## Solutions

**Exercise 1.** `A` is `{ small: number; large: number }`, `B` is `"small" | "large"`, and `C` is `number`.

**Exercise 2**

```ts
function getValues<T, K extends keyof T>(items: T[], key: K): T[K][] {
  return items.map((item) => item[key]);
}

const users = [
  { name: "Anna", age: 31 },
  { name: "Ben", age: 17 },
];

const ages = getValues(users, "age");
console.log(ages, Math.max(...ages));
```

Expected output:

```text
[ 31, 17 ] 31
```

`Math.max` accepts `ages`, because TypeScript knows that they are numbers.

**Exercise 3**

```ts
const LABELS = { en: "Hello", fr: "Bonjour" };

const getLabel = (language: keyof typeof LABELS): string => LABELS[language];

console.log(getLabel("fr"));
```

Expected output:

```text
Bonjour
```
