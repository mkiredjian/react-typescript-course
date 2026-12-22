# Lesson 33: Unions, literal types and intersections

Module 3, Chapter 2. The goal is to combine types so that wrong values become impossible.

## Union types: one of several

A **union** means "this **or** that". You write it with `|`.

```ts
function formatId(id: string | number): string {
  return `ID-${id}`;
}

console.log(formatId(42));
console.log(formatId("A7"));
```

Expected output:

```text
ID-42
ID-A7
```

You can only do things that work for **every** member of the union:

```ts
function formatId(id: string | number): string {
  return id.toUpperCase();
}
```

TypeScript reports:

```text
error TS2339: Property 'toUpperCase' does not exist on type 'string | number'.
```

A number has no `toUpperCase`. Lesson 36 shows how to handle each case separately.

## Literal types: exact values

A type can be one exact value. Alone this is not useful, but in a union it is excellent:

```ts
type Status = "loading" | "success" | "error";

function getMessage(status: Status): string {
  if (status === "loading") return "Please wait...";
  if (status === "success") return "Done!";
  return "Something went wrong";
}

console.log(getMessage("success"));
```

Expected output:

```text
Done!
```

Now a typo can't survive:

```ts
type Status = "loading" | "success" | "error";

const status: Status = "sucess";
```

TypeScript reports:

```text
error TS2820: Type '"sucess"' is not assignable to type 'Status'. Did you mean '"success"'?
```

VS Code also lists the allowed values while you type.

**Before:** `status: string` accepts any text, including mistakes.
**After:** `status: Status` accepts exactly three values.

Numbers work too: `type DiceRoll = 1 | 2 | 3 | 4 | 5 | 6`.

## A common surprise

```ts
type Theme = "light" | "dark";

function setTheme(theme: Theme) {
  console.log(theme);
}

const settings = { theme: "dark" };
setTheme(settings.theme);
```

TypeScript reports:

```text
error TS2345: Argument of type 'string' is not assignable to parameter of type 'Theme'.
```

The property `theme` could be changed later, so TypeScript infers the wide type `string`. Tell it what you mean:

```ts
type Theme = "light" | "dark";

function setTheme(theme: Theme) {
  console.log(theme);
}

const settings: { theme: Theme } = { theme: "dark" };
setTheme(settings.theme);
```

Expected output:

```text
dark
```

## Intersection types: both together

An **intersection** means "this **and** that". You write it with `&`.

```ts
type Person = { name: string };
type Contact = { email: string };

type Customer = Person & Contact;

const customer: Customer = { name: "Anna", email: "anna@example.com" };

console.log(customer.name, customer.email);
```

Expected output:

```text
Anna anna@example.com
```

A `Customer` needs **all** properties of both types.

| | Union `A \| B` | Intersection `A & B` |
| --- | --- | --- |
| Meaning | One or the other | Both together |
| Which properties can you use? | Only the shared ones | All of them |
| Typical use | Status, variants, optional results | Adding properties to a type |

Be careful with properties that contradict each other. `{ id: string } & { id: number }` needs an `id` that is text and a number at the same time, which is impossible.

## How you will use this in React

```tsx
type ButtonProps = {
  label: string;
  variant?: "primary" | "secondary" | "danger";
  size?: "small" | "large";
};

function Button({ label, variant = "primary", size = "small" }: ButtonProps) {
  return <button className={`btn-${variant} btn-${size}`}>{label}</button>;
}
```

Anyone who writes `<Button label="Save" variant="red" />` sees the error immediately. Literal unions are the most common way to describe variants of a component.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `status: string` when there are only a few values | Use a union of literals |
| Expecting to use every property of a union | Check first which member it is |
| Using `&` when you mean `\|` | `&` needs everything from both |

## Exercises

**Exercise 1 (coding).** Write a type for the days of the weekend, and a function that says which day it is.

**Exercise 2.** Which lines are errors?

```ts
type Size = "S" | "M" | "L";
const a: Size = "M";
const b: Size = "XL";
let c = "S";
const d: Size = c;
```

**Exercise 3 (coding).** `type Timestamps = { createdAt: string }`. Create a type `Article` that has a title **and** the timestamps.

## Solutions

**Exercise 1**

```ts
type WeekendDay = "Saturday" | "Sunday";

const describe = (day: WeekendDay): string => `Enjoy your ${day}!`;

console.log(describe("Sunday"));
```

Expected output:

```text
Enjoy your Sunday!
```

**Exercise 2.** The lines for `b` and `d`. `"XL"` isn't allowed. `c` was created with `let`, so its type is `string`. With `const c = "S"`, the last line would be correct.

**Exercise 3**

```ts
type Timestamps = { createdAt: string };
type Article = { title: string } & Timestamps;

const article: Article = { title: "Unions", createdAt: "2026-12-22" };

console.log(article.createdAt);
```

Expected output:

```text
2026-12-22
```
