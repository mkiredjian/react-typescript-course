# Lesson 43: Type assertions and satisfies

Module 3, Chapter 4. The goal is to know when you may overrule TypeScript, and which tool to use instead. This lesson also reviews Chapter 4.

## What is a type assertion?

With `as`, you tell TypeScript which type a value has:

```ts
const data: unknown = "hello";
const text = data as string;

console.log(text.toUpperCase());
```

Expected output:

```text
HELLO
```

**An assertion checks nothing and changes nothing.** It is only a promise from you. If you are wrong, the program fails later:

```ts
const data: unknown = 42;
const text = data as string;

console.log(typeof text);
```

Expected output:

```text
number
```

TypeScript now believes that `text` is a string, but it is a number. `text.toUpperCase()` would crash.

**Java developers:** a cast in Java is checked while the program runs and throws a `ClassCastException`. An assertion in TypeScript never fails, and that is what makes it dangerous.

## An assertion doesn't convert

```ts
const input: unknown = "25";

const wrong = input as number;
const right = Number(input);

console.log(typeof wrong, typeof right);
```

Expected output:

```text
string number
```

To change a value, use a function such as `Number(...)`.

## TypeScript stops obvious nonsense

```ts
const price = 20;
const text = price as string;
```

TypeScript reports:

```text
error TS2352: Conversion of type 'number' to type 'string' may be a mistake because neither type sufficiently overlaps with the other. If this was intentional, convert the expression to 'unknown' first.
```

You may see `value as unknown as Product` in some projects. This switches off even this last check, so treat it as a warning sign.

## When is `as` acceptable?

| Situation | Better way |
| --- | --- |
| An `unknown` value | Check it with a type guard |
| Data from an API | Validate it (Lesson 44 and Module 11) |
| An empty start value, `{} as User` | `User \| null` |
| An element that you know exists in the page | `as` is acceptable |
| In tests, with an incomplete test object | `as` is acceptable |

`as const` is different. It is not a promise about something unknown. It only asks TypeScript to keep the exact values, so it is always safe.

## `satisfies`: check without losing information

Compare three ways to write the same object.

**1. An annotation** checks the object, but forgets the details:

```ts
type Color = string | number[];

const colors: Record<string, Color> = {
  red: "#ff0000",
  green: [0, 255, 0],
};

console.log(colors.red.toUpperCase());
```

TypeScript reports:

```text
error TS2339: Property 'toUpperCase' does not exist on type 'Color'.
```

TypeScript only remembers that `red` is a `Color`, so it could be an array.

**2. `as`** hides real mistakes.

**3. `satisfies`** checks the object **and** keeps the details:

```ts
type Color = string | number[];

const colors = {
  red: "#ff0000",
  green: [0, 255, 0],
} satisfies Record<string, Color>;

console.log(colors.red.toUpperCase());
console.log(colors.green.length);
```

Expected output:

```text
#FF0000
3
```

TypeScript knows that `red` is text and `green` is an array. And a wrong value is still an error:

```ts
type Color = string | number[];

const colors = {
  red: "#ff0000",
  blue: true,
} satisfies Record<string, Color>;
```

TypeScript reports:

```text
error TS2322: Type 'boolean' is not assignable to type 'Color'.
```

| | Checks the value? | Keeps the exact type? |
| --- | --- | --- |
| `const x: T = ...` | Yes | No, it becomes `T` |
| `... as T` | Hardly | No, it becomes `T` |
| `... satisfies T` | Yes | **Yes** |

Use an annotation for most variables. Use `satisfies` for configuration objects whose exact keys and values you need later.

## How you will use this in React

```tsx
const routes = {
  home: "/",
  products: "/products",
} satisfies Record<string, string>;

// routes.home works, and routes.hmoe is an error
```

You will also meet assertions with events. In a form's submit handler, `event.currentTarget` already has the right type, so you rarely need `as`. Module 4 covers event types.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `as` to make an error disappear | Find out why TypeScript complains. It is usually right. |
| `(await response.json()) as User` and trusting it | Validate the data |
| `"25" as unknown as number` | Convert it with `Number("25")` |

## Exercises

**Exercise 1.** What is the problem?

```ts
type User = { name: string; email: string };
const user = {} as User;
console.log(user.email.toLowerCase());
```

**Exercise 2 (coding).** Write an object `icons` with text values for `save` and `delete`. TypeScript must check the values, and `icons.sav` must be an error.

**Exercise 3.** Which is safest for a value of type `unknown`: `as string`, `String(value)` or `typeof value === "string"`?

## Solutions

**Exercise 1.** The object is empty, but the assertion says that it is a complete user. `user.email` is `undefined`, and the program crashes. With `const user: User = {}`, TypeScript finds the mistake.

**Exercise 2**

```ts
const icons = {
  save: "💾",
  delete: "🗑️",
} satisfies Record<string, string>;

console.log(icons.save);
```

Expected output:

```text
💾
```

With `const icons: Record<string, string>`, every key would be allowed, and `icons.sav` would simply be `undefined`.

**Exercise 3.** `typeof value === "string"` is the safest, because it really checks. `String(value)` never crashes for normal values, but it can create useless text such as `[object Object]`. `as string` only pretends.

## Chapter 4 review

**Key takeaways**

- `keyof` gives the keys of a type, and `typeof` gives the type of a value.
- `User["address"]` gives the type of one property.
- Utility types create new types from existing ones.
- `as` checks nothing. Prefer a guard, an annotation or `satisfies`.

**Terminology**

| Term | Meaning |
| --- | --- |
| Indexed access type | The type of one property, `T["key"]` |
| Utility type | A built-in type that changes another type |
| Type assertion | `value as T`, a promise without a check |
| `satisfies` | A check that keeps the exact type |

**Knowledge assessment**

1. How do you get the type `"a" | "b"` from `const x = { a: 1, b: 2 }`?
2. Which utility type removes a property from an object type?
3. What happens while the program runs if an assertion is wrong?
4. What is the difference between `Omit` and `Exclude`?

::: details Show the answers
1. `keyof typeof x`.
2. `Omit`.
3. Nothing at that moment. The error appears later, when you use the value.
4. `Omit` removes properties from an object type. `Exclude` removes members from a union.
:::
