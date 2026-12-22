# Lesson 36: Type narrowing and type guards

Module 3, Chapter 2. The goal is to turn a wide type into an exact one, so that you can use a value safely.

## What is narrowing?

You have a `string | number`. You want to call a string method. First you check which one it is:

```ts
function format(value: string | number): string {
  if (typeof value === "string") {
    return value.toUpperCase();
  }
  return value.toFixed(2);
}

console.log(format("react"));
console.log(format(19.5));
```

Expected output:

```text
REACT
19.50
```

**What TypeScript understands:**

| Place | Type of `value` |
| --- | --- |
| At the start | `string \| number` |
| Inside the `if` | `string` |
| After the `if` | `number`, because strings have already left the function |

TypeScript reads your normal JavaScript checks and follows them. This is **narrowing**: making a type smaller. A check that does this is called a **type guard**.

## Five common guards

### 1. `typeof` for primitives

`typeof` recognizes `"string"`, `"number"`, `"boolean"`, `"undefined"` and `"function"`. For objects, arrays **and `null`**, it says only `"object"`.

### 2. Comparing with a value

```ts
type Theme = "light" | "dark" | "system";

function getColor(theme: Theme): string {
  if (theme === "system") return "Ask the computer";
  return theme === "dark" ? "black" : "white";
}

console.log(getColor("dark"));
```

Expected output:

```text
black
```

After the first line, `theme` is only `"light" | "dark"`.

### 3. Checking for missing values

```ts
function getLength(text: string | null | undefined): number {
  if (text == null) return 0;
  return text.length;
}

console.log(getLength("Hello"), getLength(null), getLength(undefined));
```

Expected output:

```text
5 0 0
```

`text == null` is the one accepted use of `==`. It is true for `null` **and** `undefined`, and for nothing else.

### 4. `Array.isArray`

```ts
function toList(value: string | string[]): string[] {
  return Array.isArray(value) ? value : [value];
}

console.log(toList("one"), toList(["one", "two"]));
```

Expected output:

```text
[ 'one' ] [ 'one', 'two' ]
```

### 5. `in` for objects

```ts
type Dog = { name: string; bark: () => string };
type Fish = { name: string; swim: () => string };

function move(animal: Dog | Fish): string {
  if ("swim" in animal) {
    return animal.swim();
  }
  return animal.bark();
}

console.log(move({ name: "Nemo", swim: () => "Splash" }));
```

Expected output:

```text
Splash
```

`"swim" in animal` checks whether the property exists.

You already know a sixth one, `instanceof`, from the previous lesson.

## Your own type guard

When a check is longer, put it into a function. The return type is special:

```ts
type Product = { name: string; price: number };

function isProduct(value: unknown): value is Product {
  return (
    typeof value === "object" &&
    value !== null &&
    "name" in value &&
    typeof value.name === "string" &&
    "price" in value &&
    typeof value.price === "number"
  );
}

const data: unknown = JSON.parse('{"name":"Laptop","price":900}');

if (isProduct(data)) {
  console.log(data.price + 5);
} else {
  console.log("Wrong data");
}
```

Expected output:

```text
905
```

`value is Product` is called a **type predicate**. It tells TypeScript: "If this function returns `true`, the value is a `Product`."

**A warning:** TypeScript believes you. If your check is wrong, the type is wrong too. For larger objects, use a library such as Zod, which Module 11 teaches.

## Filtering a list

```ts
const results = ["Anna", undefined, "Ben", null];

const names = results.filter((item) => item != null);

console.log(names.map((name) => name.toUpperCase()));
```

Expected output:

```text
[ 'ANNA', 'BEN' ]
```

Modern TypeScript understands that `names` is a `string[]`. In older code you will see `(item): item is string => ...` for the same purpose.

## When narrowing stops working

```ts
type User = { name: string };

let user: User | null = { name: "Anna" } as User | null;

if (user !== null) {
  setTimeout(() => {
    console.log(user.name);
  }, 100);
}

user = null;
```

TypeScript reports:

```text
error TS18047: 'user' is possibly 'null'.
```

The function inside `setTimeout` runs later, and `user` may have changed by then. Here it really has! With `const`, the value can't change, and the narrowing stays.

## How you will use this in React

```tsx
if (error !== null) return <p>Error: {error}</p>;
if (user === null) return <p>Loading...</p>;

return <h1>{user.name}</h1>;
```

Each early `return` removes one case. In the last line, TypeScript knows that the user exists.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `typeof value === "object"` without checking for `null` | Add `value !== null` |
| `typeof list === "array"` | This doesn't exist. Use `Array.isArray`. |
| Narrowing a `let` that is used later in a callback | Use `const` |

## Exercises

**Exercise 1 (coding).** Write `double(value: number | number[])`. It doubles one number, or every number in a list.

**Exercise 2 (coding).** Write the type guard `isString(value: unknown)`. Use it to keep only the texts from `[1, "a", true, "b"]`.

**Exercise 3.** Why is this wrong for an empty text?

```ts
function show(text: string | null) {
  if (!text) return "Nothing was sent";
  return text;
}
```

## Solutions

**Exercise 1**

```ts
function double(value: number | number[]): number | number[] {
  if (Array.isArray(value)) {
    return value.map((n) => n * 2);
  }
  return value * 2;
}

console.log(double(4), double([1, 2]));
```

Expected output:

```text
8 [ 2, 4 ]
```

**Exercise 2**

```ts
function isString(value: unknown): value is string {
  return typeof value === "string";
}

const texts = [1, "a", true, "b"].filter(isString);

console.log(texts.join("-"));
```

Expected output:

```text
a-b
```

**Exercise 3.** `""` is falsy, so an empty text is treated as `null`. Write `text === null`.
