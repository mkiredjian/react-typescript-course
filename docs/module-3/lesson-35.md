# Lesson 35: any, unknown, never and void

Module 3, Chapter 2. The goal is to understand four special types, and to stop using `any`.

## Overview

| Type | Meaning | How often will you use it? |
| --- | --- | --- |
| `any` | "Don't check this" | Never, if possible |
| `unknown` | "It could be anything, so check first" | For data from outside |
| `void` | "This function returns nothing useful" | Often, for event handlers |
| `never` | "This can't happen" | Sometimes, for safety checks |

## `any`: the off switch

```ts
const product: any = { name: "Laptop" };

console.log(product.price);
console.log(product.nmae);
```

Expected output:

```text
undefined
undefined
```

TypeScript reports nothing, although both properties don't exist. With `any`, you have paid for TypeScript and switched it off.

**It also spreads.** Everything you take out of an `any` value is `any` too:

```ts
const response: any = { total: "50" };
const total = response.total;
const withTax = total + 10;

console.log(withTax);
```

Expected output:

```text
5010
```

This is the bug from Lesson 2 again, and TypeScript couldn't help.

**Where does `any` come from?** You write it yourself, an old library has no types, or a function returns it. `JSON.parse` and `response.json()` both return `any`.

## `unknown`: the safe version

`unknown` also accepts every value. But you can't **use** it until you have checked it:

```ts
function printLength(value: unknown) {
  console.log(value.length);
}
```

TypeScript reports:

```text
error TS18046: 'value' is of type 'unknown'.
```

Now with a check:

```ts
function printLength(value: unknown) {
  if (typeof value === "string") {
    console.log(value.length);
  } else {
    console.log("Not a text");
  }
}

printLength("React");
printLength(42);
```

Expected output:

```text
5
Not a text
```

Imagine a closed box. With `any`, you put your hand in without looking. With `unknown`, you must open the box and look first.

### Errors are `unknown`

In JavaScript, you can `throw` anything, even a text or a number. So the type in `catch` is `unknown`:

```ts
function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return "Unknown error";
}

try {
  throw new Error("Connection lost");
} catch (error) {
  console.log(getErrorMessage(error));
}
```

Expected output:

```text
Connection lost
```

`instanceof` checks whether a value was created from a class, as in Java. Keep this small function. You will need it in every project.

## `void`: nothing to return

```ts
function logSale(product: string): void {
  console.log(`Sold: ${product}`);
}

logSale("Mouse");
```

Expected output:

```text
Sold: Mouse
```

`void` is most important in the types of callbacks:

```ts
type ClickHandler = (id: number) => void;

const handleClick: ClickHandler = (id) => {
  console.log(`Clicked ${id}`);
};

handleClick(5);
```

Expected output:

```text
Clicked 5
```

`(id: number) => void` means: "a function that receives a number, and I will ignore whatever it returns."

## `never`: impossible

`never` is the type that has **no** values. A function that always throws an error returns `never`:

```ts
function fail(message: string): never {
  throw new Error(message);
}

try {
  fail("Not allowed");
} catch {
  console.log("Stopped");
}
```

Expected output:

```text
Stopped
```

Its best use is to check that you have handled every case:

```ts
type Status = "loading" | "success" | "error";

function getIcon(status: Status): string {
  switch (status) {
    case "loading":
      return "⏳";
    case "success":
      return "✅";
    default: {
      const missing: never = status;
      return missing;
    }
  }
}
```

TypeScript reports:

```text
error TS2322: Type '"error"' is not assignable to type 'never'.
```

We forgot `"error"`, so something **can** still arrive in `default`, and TypeScript tells us exactly what. This is called an **exhaustiveness check**. If a colleague adds a new status next year, TypeScript will show every place that needs a change.

## How you will use this in React

```tsx
type SearchBoxProps = {
  onSearch: (text: string) => void;
};
```

- Almost every "on..." prop is a function that returns `void`.
- `getErrorMessage` turns an unknown error into a text for the user.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| Using `any` because an error is difficult | Read the message, or use `unknown` and check |
| `const data: Product = await response.json()` and trusting it | It is `any` in disguise. Lesson 44 shows a safe way. |
| `error.message` in `catch` without a check | Use `instanceof Error` |

## Exercises

**Exercise 1.** What is the difference between `any` and `unknown`, in one sentence?

**Exercise 2 (coding).** Write `toNumber(value: unknown): number`. Return numbers as they are, convert text, and return 0 for everything else.

**Exercise 3 (coding).** Complete `getIcon` above so that TypeScript accepts it.

## Solutions

**Exercise 1.** Both accept every value, but `unknown` makes you check before you use it.

**Exercise 2**

```ts
function toNumber(value: unknown): number {
  if (typeof value === "number") return value;
  if (typeof value === "string") {
    const result = Number(value);
    return Number.isNaN(result) ? 0 : result;
  }
  return 0;
}

console.log(toNumber(5), toNumber("12"), toNumber("abc"), toNumber(null));
```

Expected output:

```text
5 12 0 0
```

**Exercise 3**

```ts
type Status = "loading" | "success" | "error";

function getIcon(status: Status): string {
  switch (status) {
    case "loading":
      return "⏳";
    case "success":
      return "✅";
    case "error":
      return "❌";
    default: {
      const missing: never = status;
      return missing;
    }
  }
}

console.log(getIcon("error"));
```

Expected output:

```text
❌
```
