# Lesson 128: Zod, describing and checking data

Module 11, Chapter 1. The goal is to describe data once, and get both the check and the type.

## What problem does it solve?

TypeScript types disappear when your program runs. They can't check what a user types or what a server sends. So you write everything twice: a type, and a function that checks. Sooner or later, they are different.

**Zod** turns it around: you write a **schema**, and the type comes from it.

```powershell
npm install zod
```

```ts
import { z } from "zod";

const userSchema = z.object({
  name: z.string().min(1),
  age: z.number().int().min(18),
});

type User = z.infer<typeof userSchema>; // { name: string; age: number }
```

In Java, you know the idea from Bean Validation: `@NotBlank String name`, `@Min(18) int age`. There, the annotations are on the class. Here, the schema creates the "class".

This course uses **Zod 4**. In tutorials for version 3, you see `z.string().email()` and `{ message: "..." }`. Today it is `z.email()` and simply `"..."` or `{ error: "..." }`.

<video controls preload="none" poster="/videos/lesson-128-demo-1.jpg" src="/videos/lesson-128-demo-1.mp4"></video>

## Checking

```ts
const result = userSchema.safeParse(data);

if (result.success) {
  result.data;  // User
} else {
  result.error; // a list of problems
}
```

| Function | With wrong data |
| --- | --- |
| `safeParse(data)` | Returns `{ success: false, error }` |
| `parse(data)` | Throws an error |

The result is a discriminated union. After `if (result.success)`, TypeScript knows that `data` exists.

## Try it

```ts
// src/orderSchema.ts
import { z } from "zod";

export const orderSchema = z.object({
  customer: z.string().trim().min(1, "Please enter a name"),
  email: z.email("This is not an email address"),
  size: z.enum(["S", "M", "L"], "Choose S, M or L"),
  quantity: z.number("The quantity must be a number").int().min(1).max(10),
  giftText: z.string().max(100).optional(),
});

export type Order = z.infer<typeof orderSchema>;
```

```tsx
// src/SchemaPlayground.tsx
import { useState } from "react";
import { z } from "zod";
import { orderSchema } from "./orderSchema";

const example = `{
  "customer": "  Anna ",
  "email": "anna@mail",
  "size": "XL",
  "quantity": 2,
  "color": "red"
}`;

function check(text: string) {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return "This is not valid JSON.";
  }
  const result = orderSchema.safeParse(data);
  return result.success
    ? `✅ Correct:\n${JSON.stringify(result.data, null, 2)}`
    : `❌ Problems:\n${z.prettifyError(result.error)}`;
}

function SchemaPlayground() {
  const [text, setText] = useState(example);

  return (
    <>
      <label>
        Data
        <br />
        <textarea
          rows={7}
          cols={34}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
      </label>
      <pre style={{ whiteSpace: "pre-wrap" }}>{check(text)}</pre>
    </>
  );
}

export default SchemaPlayground;
```

<LiveDemo name="l128-1/SchemaPlayground" />

Correct the email and the size. Then look at the result:

- The spaces around "Anna" are gone, because of `trim()`. So Zod doesn't only check, it can also **clean**.
- `color` has disappeared. Fields that are not in the schema are removed. With `z.strictObject` they would be an error.

## The most important building blocks

```ts
z.string().trim().min(1, "Required").max(50)
z.email()   z.url()   z.uuid()   z.iso.date()      // formats
z.number().int().positive().multipleOf(5)
z.boolean()
z.enum(["admin", "user"])
z.array(z.string()).min(1, "Add at least one")
z.object({ street: z.string(), city: z.string() })
z.literal(true, "Please accept the rules")         // exactly this value
```

| Addition | Type |
| --- | --- |
| `.optional()` | `string \| undefined` |
| `.nullable()` | `string \| null` |
| `.default("M")` | A missing value becomes `"M"` |

**An empty text field is `""`, not `undefined`.** So `z.string().min(1)` is a required field, and `z.string()` alone allows an empty text. This surprises everybody at first.

## Your own rules: `refine`

```ts
const passwordSchema = z
  .object({
    password: z.string().min(8, "At least 8 characters"),
    repeat: z.string(),
  })
  .refine((values) => values.password === values.repeat, {
    error: "The passwords are different",
    path: ["repeat"],
  });
```

`refine` compares several fields. `path` says at which field the error should appear.

## Changing: `transform` and `coerce`

```ts
const tagsSchema = z.string().transform((text) => text.split(",").map((tag) => tag.trim()));
tagsSchema.parse("react, css"); // ["react", "css"]

const pageSchema = z.coerce.number().int().min(1);
pageSchema.parse("3"); // 3
```

`coerce` calls `Number(...)` first. **Be careful:** `Number("")` is `0`. So an empty field becomes 0, and `z.coerce.number()` accepts it. Add a rule such as `min(1)`, or do it step by step:

```ts
const ageSchema = z
  .string()
  .trim()
  .min(1, "Please enter your age")
  .transform(Number)
  .pipe(z.number("Please enter a number").int().min(18, "You must be 18 or older"));
```

`pipe` gives the result to the next schema. A reader sees exactly what happens.

### Two types: input and output

If a schema changes something, there are two types:

```ts
type AgeInput = z.input<typeof ageSchema>;   // string: what the user types
type AgeOutput = z.output<typeof ageSchema>; // number: what your code gets
```

`z.infer` is the same as `z.output`. In forms, this difference is important (Lesson 129).

## Schemas from schemas

```ts
const productSchema = z.object({
  id: z.number(),
  name: z.string().min(1),
  priceInCents: z.number().int().positive(),
});

const newProductSchema = productSchema.omit({ id: true });
const changesSchema = newProductSchema.partial();
const withStockSchema = productSchema.extend({ stock: z.number().int() });
```

The same operations exist for types (`Omit`, `Partial`, Lesson 42). Here you get the check too.

## Different shapes: `discriminatedUnion`

```ts
const paymentSchema = z.discriminatedUnion("method", [
  z.object({ method: z.literal("invoice") }),
  z.object({ method: z.literal("paypal"), account: z.email("Your PayPal email") }),
]);
```

Zod looks at `method` first and checks only the matching object. The type is the discriminated union that you know from Lesson 37. We use it in Lesson 131.

## Where else is it useful?

Everywhere where data comes **from outside**:

```ts
// A server (Lesson 93): no type guard by hand any more
const products = z.array(productSchema).parse(await request("/api/products"));

// The address (Lesson 87)
const filters = z.object({ page: z.coerce.number().int().min(1).catch(1) }).parse(
  Object.fromEntries(searchParams),
);

// localStorage (Lesson 111)
merge: (saved, current) => ({ ...current, ...settingsSchema.safeParse(saved).data }),
```

`.catch(1)` means: if something is wrong, use 1.

Inside of your app, you don't need Zod. There, TypeScript is enough. **Check at the border, then trust.**

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `z.string()` for a required field | `.min(1, "...")` |
| `z.coerce.boolean()` for the text `"false"` | Every text except `""` becomes `true`. Use `z.stringbool()` |
| Writing the type by hand next to the schema | `z.infer` |
| Creating the schema inside of a component | Outside. It never changes |
| Using the original data after the check | Use `result.data`, it is clean |

## Exercises

**Exercise 1.** Write a schema for a room booking: `guests` (whole number, 1 to 4), `from` and `to` (dates as text), and `to` must be later than `from`.

**Exercise 2.** What is the result?

```ts
z.object({ name: z.string().trim().min(2) }).safeParse({ name: " A " }).success;
```

**Exercise 3.** Create the type for a schema that turns `"12,50"` (German style) into cents.

## Solutions

**Exercise 1.**

```ts
const bookingSchema = z
  .object({
    guests: z.number().int().min(1).max(4),
    from: z.iso.date(),
    to: z.iso.date(),
  })
  .refine((booking) => booking.to > booking.from, {
    error: "The end must be after the start",
    path: ["to"],
  });
```

Texts in the format `2026-12-24` can be compared with `>`, because the year comes first.

**Exercise 2.** `false`. After `trim`, only one letter is left.

**Exercise 3.**

```ts
const centsSchema = z
  .string()
  .trim()
  .regex(/^\d+(,\d{1,2})?$/, "Please write a price like 12,50")
  .transform((text) => Math.round(Number(text.replace(",", ".")) * 100));

type Input = z.input<typeof centsSchema>;   // string
type Output = z.output<typeof centsSchema>; // number
```
