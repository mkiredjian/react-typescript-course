# Lesson 34: Enums and their alternatives

Module 3, Chapter 2. The goal is to recognize enums in existing code, and to use the modern alternatives in new code.

## What is an enum?

An **enum** is a named group of fixed values. You will see it in many existing TypeScript projects:

```ts
enum OrderStatus {
  New = "NEW",
  Paid = "PAID",
  Shipped = "SHIPPED",
}
```

With our settings, TypeScript reports:

```text
error TS1294: This syntax is not allowed when 'erasableSyntaxOnly' is enabled.
```

**Why?** Almost all TypeScript syntax can simply be removed to get JavaScript. An enum can't, because it creates a real object while the program runs. New Vite projects and Node.js only *remove* types, so they don't allow enums by default.

Enums in Java are powerful classes with methods. TypeScript enums are much simpler, so you lose very little without them.

## Alternative 1: a union of literals

```ts
type OrderStatus = "NEW" | "PAID" | "SHIPPED";

function canCancel(status: OrderStatus): boolean {
  return status !== "SHIPPED";
}

console.log(canCancel("PAID"), canCancel("SHIPPED"));
```

Expected output:

```text
true false
```

This is the best choice in most situations. It is short, it creates no extra code, and it matches the text that APIs send.

## Alternative 2: an object with `as const`

A union exists only as a type, so you can't loop over it. Sometimes you need the values while the program runs, for example to fill a dropdown list:

```ts
const ORDER_STATUS = {
  New: "NEW",
  Paid: "PAID",
  Shipped: "SHIPPED",
} as const;

type OrderStatus = (typeof ORDER_STATUS)[keyof typeof ORDER_STATUS];

const status: OrderStatus = ORDER_STATUS.Paid;

console.log(status);
console.log(Object.values(ORDER_STATUS));
```

Expected output:

```text
PAID
[ 'NEW', 'PAID', 'SHIPPED' ]
```

**Step by step:**

1. `as const` makes the object read-only and keeps the exact values. The type of `Paid` is `"PAID"`, not `string`.
2. `typeof ORDER_STATUS` is the type of that object.
3. `keyof` gives its keys: `"New" | "Paid" | "Shipped"`.
4. The square brackets read the values of those keys: `"NEW" | "PAID" | "SHIPPED"`.

Line 7 of the code looks difficult now. Lesson 41 explains `keyof` and `typeof` slowly.

## Alternative 3: an array with `as const`

When the names and the values are the same, an array is simpler:

```ts
const SIZES = ["S", "M", "L"] as const;

type Size = (typeof SIZES)[number];

const mySize: Size = "M";

console.log(SIZES.length, mySize);
```

Expected output:

```text
3 M
```

`(typeof SIZES)[number]` means "the type of any element". The result is `"S" | "M" | "L"`. You write the list once, and the type follows it.

## Which one should you choose?

| You need | Choose |
| --- | --- |
| Only a type | A union of literals |
| The values as a list, for example in a dropdown | An array with `as const` |
| Readable names for unclear values, such as `3 = shipped` | An object with `as const` |
| To work on a project that already uses enums | Keep using its enums |

## If you meet an enum

- `OrderStatus.Paid` reads the value.
- Plain text isn't accepted: `const s: OrderStatus = "PAID"` is an error, even though the value is the same.
- Enums **without** values get numbers: 0, 1, 2. If somebody changes the order later, the meaning of saved data changes too.

## How you will use this in React

```tsx
const SORT_OPTIONS = ["newest", "cheapest", "popular"] as const;
type SortOption = (typeof SORT_OPTIONS)[number];

<select value={sort} onChange={handleChange}>
  {SORT_OPTIONS.map((option) => (
    <option key={option} value={option}>
      {option}
    </option>
  ))}
</select>
```

If you add `"rating"` to the array, both the dropdown and the type change.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| Forgetting `as const` | The type becomes `string`, and typos are accepted |
| Writing the array and the union separately | Create the type from the array |
| Mixing enums and unions in one project | Choose one style |

## Exercises

**Exercise 1 (coding).** Create the roles `admin`, `editor` and `viewer` as an array, and a type `Role` from it.

**Exercise 2 (coding).** Write `isRole(text: string): boolean`, which uses this array.

**Exercise 3.** Your colleague wants to use an enum in a new Vite project and gets error TS1294. What do you recommend?

## Solutions

**Exercises 1 and 2**

```ts
const ROLES = ["admin", "editor", "viewer"] as const;
type Role = (typeof ROLES)[number];

function isRole(text: string): boolean {
  return ROLES.some((role) => role === text);
}

const myRole: Role = "editor";

console.log(myRole, isRole("admin"), isRole("boss"));
```

Expected output:

```text
editor true false
```

`ROLES.includes(text)` is an error, because `text` can be any string and the array accepts only the three roles. `some` with a comparison works.

**Exercise 3.** Use a union of literals, or an object with `as const` if the values are needed while the program runs. Don't switch off the setting only for this.
