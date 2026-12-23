# Lesson 142: Reading TypeScript errors

Module 12, Chapter 4. The goal is to understand the messages of the compiler, even the long ones.

## Errors are free tests

A TypeScript error is a bug that no user will ever see. But only if you understand it. Many people read "Type ... is not assignable to type ..." and add `as any` until the message is gone. Then the bug is still there, only the warning isn't.

All messages in this lesson are real, from TypeScript 7.1.

## The structure of a message

```text
src/App.tsx(16,52): error TS2322: Type '"medium"' is not assignable to type '"large" | "small" | undefined'.
└── where ───────┘        └ code ┘      └ what you have ┘                    └ what is wanted ┘
```

Read "**not assignable**" as "**doesn't fit into**": the first type doesn't fit into the second one. The code `TS2322` is useful for a web search. It never changes, but the text is sometimes different.

## The eight messages that you will see most often

### 1. Something is missing

```text
TS2741: Property 'onPress' is missing in type '{ label: string; }' but required in type 'ButtonProps'.
```

The component `<PressButton label="Save" />` needs another prop. Add it, or make it optional in the type with `onPress?:`.

### 2. A text, but which one?

```text
TS2322: Type 'string' is not assignable to type '"large" | "small" | undefined'.
```

```tsx
const config = { size: "small" };
<PressButton label="Save" size={config.size} />
```

You think: "But it **is** small!" TypeScript thinks: `config.size` can be changed later, so its type is `string`. Tell it that nothing changes:

```tsx
const config = { size: "small" } as const;
```

### 3. Possibly undefined

```text
TS2532: Object is possibly 'undefined'.
TS18048: 'name' is possibly 'undefined'.
```

```tsx
users.find((user) => user.name === "Anna").address.city
```

`find` returns `undefined` if there is no Anna. The message asks you a good question: **what should happen then?**

```tsx
const anna = users.find((user) => user.name === "Anna");
if (!anna) return <p>Anna was not found.</p>;
return <p>{anna.address.city}</p>;
```

The operator `!` (`find(...)!.address`) only turns the message off.

### 4. The empty state

```text
TS2353: Object literal may only specify known properties, and 'name' does not exist in type '(prevState: null) => null'.
```

A strange text. It comes from this line:

```tsx
const [user, setUser] = useState(null);
```

TypeScript only sees `null`, so the state can be nothing but `null`. If a message about `setState` looks crazy, look at `useState`:

```tsx
const [user, setUser] = useState<User | null>(null);
```

The same happens with `useState([])`: write `useState<User[]>([])`.

### 5. The wrong member of a union

```text
TS2339: Property 'data' does not exist on type 'R'.
  Property 'data' does not exist on type '{ status: "error"; message: string; }'.
```

The second line is the important one: `data` exists only in one of the two cases. Check first: `if (result.status === "ok")` (Lesson 37).

### 6. An object as a child

```text
TS2322: Type 'User' is not assignable to type 'ReactNode'.
```

`ReactNode` is everything that React can show. A whole user isn't. You wanted `{user.name}`.

### 7. A typing mistake

```text
TS2561: Object literal may only specify known properties, but 'adress' does not exist in type 'User'. Did you mean to write 'address'?
```

Yes, I did.

### 8. A parameter without a type

```text
TS7006: Parameter 'x' implicitly has an 'any' type.
```

TypeScript can't guess the parameters of your own function. Write the type. Inside `onClick={(event) => ...}`, it knows the type already.

## Long messages: begin at the end

```text
TS2322: Type '(id: number) => void' is not assignable to type '(id: string) => void'.
  Types of parameters 'id' and 'id' are incompatible.
    Type 'string' is not assignable to type 'number'.
```

Each indented line goes one step deeper: the function doesn't fit, **because** the parameter doesn't fit, **because** a `string` isn't a `number`. The **last** line is the real reason. The first line tells you where it has an effect.

This is like `Caused by:` in a Java stack trace. There too, the lowest one is usually the interesting one.

With libraries, such a message can have 20 lines. The method stays the same:

1. Read the last line.
2. Which property is it about? It is in the lines above, in quotes.
3. Look at both types in the editor.

## Tools in VS Code

| Action | Result |
| --- | --- |
| Move the mouse over a name | Shows its type. The most important tool |
| `F12` | Go to the definition |
| `F8` | Go to the next error |
| `Ctrl+.` | Suggested repairs, such as a missing import |
| `Ctrl+Shift+M` | List of all problems |

If VS Code shows an error that doesn't exist anymore: `Ctrl+Shift+P`, then **TypeScript: Restart TS Server**.

And for the whole project:

```powershell
npx tsc -b
```

VS Code checks only open files. `tsc -b` checks everything, and so does `npm run build`. **`npm run dev` and Vitest don't check types at all.** They only remove them. So a test can be green while the build fails.

## Find the place: cut the problem into pieces

If you don't understand a large expression, put a part of it into a constant with a type:

```tsx
// Where exactly is the problem?
const total = items.filter(isActive).map(toRow).reduce(sum, 0);

// Now the error appears in the right line
const active: Item[] = items.filter(isActive);
const rows: Row[] = active.map(toRow);
const total: number = rows.reduce(sum, 0);
```

Afterwards, you can put it together again.

## When TypeScript is really wrong

It happens, for example with old libraries. Then use the smallest possible exception:

```ts
// @ts-expect-error The types of old-chart 2.1 don't know "height"
drawChart({ height: 200 });
```

| | Effect |
| --- | --- |
| `as any` | Turns off all checks, also for everything that is calculated from it |
| `// @ts-ignore` | Ignores the next line, forever |
| `// @ts-expect-error` | Ignores the next line, and **reports it when it is no longer necessary** |

Always write the reason next to it.

## Testing types

For a complicated generic type, you can write a test:

```ts
// src/types.test.ts
import { expectTypeOf, it } from "vitest";
import type { Order } from "./price";

it("knows the types of an order", () => {
  expectTypeOf<Order["quantity"]>().toEqualTypeOf<number>();
  expectTypeOf<Order>().toHaveProperty("isStudent");
});
```

When you run it, nothing is compared, because types don't exist at that time. The check happens in `tsc -b`. You need this for libraries, and rarely in an app.

## Common mistakes

| Mistake | Better |
| --- | --- |
| `as User` for data from the server | Check it with Zod (Lesson 128) |
| `!` after each `find` | Decide what happens in the other case |
| Repairing the last error of 30 | Begin with the first one. Often it is the reason for the others |
| Making everything optional with `?` | Then you get "possibly undefined" everywhere |

## Exercises

**Exercise 1.** What is wrong? Repair the code.

```text
TS2345: Argument of type 'string | null' is not assignable to parameter of type 'string'.
  Type 'null' is not assignable to type 'string'.
```

```ts
const settings = JSON.parse(localStorage.getItem("settings"));
```

**Exercise 2.** Read only the message. What did the developer probably do?

```text
TS2741: Property 'zip' is missing in type '{ city: string; }' but required in type '{ city: string; zip: string; }'.
```

**Exercise 3.** `npm run test:run` is green, but `npm run build` reports an error in a test file. Is that possible? Why?

## Solutions

**Exercise 1.** `getItem` returns `null` if there is nothing. Decide what should happen then:

```ts
const settings: unknown = JSON.parse(localStorage.getItem("settings") ?? "{}");
```

`JSON.parse` returns `any`. With `unknown`, you must check the content before you use it.

**Exercise 2.** An address was written with a city, but without a zip code. The type isn't named in the message, so it was probably written directly inside another type.

**Exercise 3.** Yes. Vitest removes the types without checking them. `npm run build` starts with `tsc -b`, and that checks the test files in `src` too.
