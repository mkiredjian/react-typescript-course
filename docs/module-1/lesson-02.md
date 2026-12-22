# Lesson 2: What TypeScript is, and JavaScript vs TypeScript

Module 1, Chapter 1. The goal is to understand which problem TypeScript solves and how it differs from JavaScript. You don't need to install anything yet.

## What is TypeScript?

**TypeScript is JavaScript with types.** You write normal JavaScript and add descriptions of your data. A tool then checks that your code respects those descriptions.

- **Type:** a description of what a value is and what you can do with it. `60` is a `number`, and `"60"` is a `string` (text).
- **Type checking:** comparing how you use values with their types, and reporting mistakes.
- **Compiler:** a program that translates code from one form to another. The TypeScript compiler is called `tsc`. It checks the types and produces JavaScript.

Browsers run JavaScript, not TypeScript. So TypeScript helps you **while you write the code**, and JavaScript is what finally **runs**.

## The problem: JavaScript finds mistakes late

JavaScript is **dynamically typed**: a variable can hold any kind of value, and types only matter while the program is running.

```js
function addShipping(total) {
  return total + 5;
}

console.log(addShipping(60));
console.log(addShipping("60"));
```

Expected output:

```text
65
605
```

**Line by line:**

1. `function addShipping(total)` accepts any value. Nothing says that `total` must be a number.
2. `return total + 5` adds two numbers. If one side is text, though, `+` joins them as text.
3. `addShipping(60)` calculates 60 + 5 and returns `65`.
4. `addShipping("60")` joins `"60"` and `5` and returns the text `"605"`.

This is a realistic bug, because the value of an HTML input field is text, even when the user types a number. JavaScript shows no error. The customer simply sees a total of 605.

## TypeScript's solution

TypeScript is **statically typed**: types are checked before the program runs.

```ts
function addShipping(total: number): number {
  return total + 5;
}

console.log(addShipping("60"));
```

Only two things are new:

| Code | Meaning |
| --- | --- |
| `total: number` | The parameter `total` must be a number |
| `): number` | The function returns a number |

These additions are called **type annotations**. TypeScript now reports:

```text
error TS2345: Argument of type 'string' is not assignable to parameter of type 'number'.
```

How to read this message:

- **TS2345** is the error code. You can search for it online.
- **Argument** is the value you sent, here `"60"`.
- **Not assignable to** means "cannot be used as".
- **Parameter** is what the function expects, here a `number`.

### Watch: catch a bug before the code runs

<video controls preload="metadata" playsinline width="100%" poster="/videos/lesson-02-demo-1.jpg" src="/videos/lesson-02-demo-1.mp4"></video>

*55 seconds, no sound. The explanations are written on the screen.*

**[Try this code in the TypeScript Playground](https://www.typescriptlang.org/play/?#code/GYVwdgxgLglg9mABAQwCaoMoAsYAdcxgDmAFFHFMgDYBciYIAtgEYCmATgJR0MseIBvAFCJE7VlBDsk5SlUQBqRAFYA3EIC+QoRAQBnOFVYA6KnFJpMOfIVIAiAGwAGO507qgA)**, an online editor. Change `"60"` to `60` and the error disappears.

## Types can describe objects too

Most data in an application is made of objects. In JavaScript, a typo in a property name gives no error:

```js
const laptop = { name: "Laptop", price: 900 };

console.log(laptop.pirce);
```

Expected output:

```text
undefined
```

`undefined` means "there is no value here". With TypeScript, we first describe the object:

```ts
type Product = {
  name: string;
  price: number;
};

const laptop: Product = { name: "Laptop", price: 900 };

console.log(laptop.pirce);
```

**Line by line:**

1. `type Product = { ... }` creates a type and names it `Product`.
2. `name: string;` says that every product has a name, and it is text.
3. `price: number;` says that every product has a price, and it is a number.
4. `const laptop: Product` says that `laptop` must match that description.
5. `laptop.pirce` is a typo, so TypeScript reports an error and suggests a fix:

```text
error TS2551: Property 'pirce' does not exist on type 'Product'. Did you mean 'price'?
```

### Watch: find typos and missing data

<video controls preload="metadata" playsinline width="100%" poster="/videos/lesson-02-demo-2.jpg" src="/videos/lesson-02-demo-2.mp4"></video>

*46 seconds, no sound. The explanations are written on the screen.*

**[Try this code in the TypeScript Playground](https://www.typescriptlang.org/play/?#code/C4TwDgpgBACgTgewCYFcDGwoF4oG8BQUUAdgIYC2EAXFAM7BwCWxA5gNyFRhNrUkrkARhDgcAvh3xoExelAA2pMMARga8ZOkw5cJCnwBEAGSUqwBqBPxSZtBPIgA6eQhYAKRctWOwjOLwBKDiA)** and fix both errors.

## You don't need to write every type

TypeScript can often work out a type from the value. This is called **type inference**.

```ts
let city = "Yerevan";
city = 42;
```

There is no annotation, but TypeScript sees text on line 1 and decides that `city` is a `string`. Line 2 is therefore an error:

```text
error TS2322: Type 'number' is not assignable to type 'string'.
```

A good starting rule: write types for function parameters and for the shape of your data, and let TypeScript infer the rest. Module 3 covers this in detail.

## How does it work?

1. You write `cart.ts`. TypeScript files end in `.ts`, or `.tsx` when they contain JSX.
2. The compiler checks the types and reports mistakes.
3. It removes the types and creates `cart.js`.
4. The browser or Node.js runs `cart.js`.

| You write (`cart.ts`) | What runs (`cart.js`) |
| --- | --- |
| `function addShipping(total: number): number {` | `function addShipping(total) {` |
| `return total + 5;` | `return total + 5;` |
| `}` | `}` |

The types are gone. This is called **type erasure**, and it has an important result: **TypeScript doesn't check your data while the program runs.**

### Types don't check data from outside

```ts
type Product = {
  name: string;
  price: number;
};

const product: Product = JSON.parse('{"name":"Laptop","price":"900"}');

console.log(product.price + 5);
```

`JSON.parse` turns text into an object, just as you do with a server response. TypeScript reports no error here, but the output is:

```text
9005
```

The data contained `"900"` as text. TypeScript can't see inside data that arrives later, so it trusted our `Product` description. Module 11 solves this with Zod, a library that checks data while the program runs.

## JavaScript vs TypeScript

| Question | JavaScript | TypeScript |
| --- | --- | --- |
| When are type mistakes found? | While running, or never | While you write and compile |
| File extension | `.js`, `.jsx` | `.ts`, `.tsx` |
| Runs directly in a browser? | Yes | No, the types are removed first |
| Type annotations | No | Yes, and many can be inferred |
| Editor help | Good | Better, because the editor knows the shape of your data |
| Cost | Less to learn | Types to learn, plus a compile step |

**When is plain JavaScript enough?** For a very small script or a quick experiment. For an application that grows, or that several people maintain, TypeScript usually repays the extra work. The biggest gain comes when you change code: rename a property, and the compiler lists the places that no longer match.

### If you know Java

| Topic | Java | TypeScript |
| --- | --- | --- |
| Type position | `int total` | `total: number` |
| Numbers | `int`, `long`, `double` and others | Usually just `number` |
| What makes types compatible? | Their declared names (**nominal** typing) | Their shape (**structural** typing) |
| At run time | Classes exist, and generic type arguments are erased | Type annotations and types like `Product` are all erased |

The third row is the biggest surprise. This code is valid:

```ts
type User = { name: string };
type Customer = { name: string };

const user: User = { name: "Anna" };
const customer: Customer = user;

console.log(customer.name);
```

Expected output:

```text
Anna
```

`User` and `Customer` have the same shape, so TypeScript accepts one as the other. Java would reject this for two separate classes.

## Common mistakes

| Mistake | Correct idea |
| --- | --- |
| "TypeScript is a completely different language." | It builds on JavaScript. You still need to know JavaScript well. |
| "If it compiles, it has no bugs." | Types find type mistakes. They don't find wrong logic, such as adding 50 instead of 5. |
| "Types check my API responses." | Types are erased before the program runs, so check outside data separately. |
| Writing `Number` or `String` as a type | Use lowercase `number` and `string`. |
| Using `any` to silence an error | `any` switches off checking for that value. Read the message and fix the cause. |

## Remember from this lesson

- TypeScript is JavaScript plus types, checked before the program runs.
- The browser receives JavaScript, because the types are removed.
- TypeScript can infer many types, so you don't have to write them all.
- Types are compared by shape, not by name.
- Types do not check data that arrives while the program runs.

## Exercises

**Exercise 1.** What does each line print in JavaScript?

- a) `console.log(10 + 5);`
- b) `console.log("10" + 5);`
- c) `console.log("10" * 5);`

**Exercise 2.** Which mistakes can TypeScript find before the program runs?

- a) Calling `getTotal(20)` when the function needs two numbers.
- b) Calculating a discount of 20% when the business rule says 10%.
- c) Writing `user.emial` instead of `user.email`.
- d) A server that sends a price as text instead of a number.

**Exercise 3 (coding).** Convert this JavaScript to TypeScript. Create a `Book` type and add types to the function. Then find the two calls that TypeScript rejects and explain why.

```js
function applyDiscount(book, percent) {
  return book.price - (book.price * percent) / 100;
}

const book = { title: "Clean Code", price: 40 };

console.log(applyDiscount(book, 10));
console.log(applyDiscount(book, "10%"));
console.log(applyDiscount({ title: "Clean Code" }, 10));
```

**[Open the exercise in the Playground](https://www.typescriptlang.org/play/?#code/GYVwdgxgLglg9mABAQwA6oDYE8AiMDOEc4UAFAEZxwDWANIqgKYBOEjYUAlIgN4BQiRM0ZQQzJJRoA6VMxhtEAWkQUq1GXIUAqBizYduAekQBGAAxmA3HwC+fPkTD4oiSdUQBeXolhQMjAC5EACIAYX9kJFC4ABNGYPpZeUDEABYzRBtrBwR8OH8pDDgAc1I0TFwCIhJVGnpzTk5rRzyCotLy7DxCYg5auhDzAFJgxubc-MZCkrL0Lqresh4fGD8UsIio2PjM+rMxviA)**

**Exercise 4.** Your colleague says: "We use TypeScript, so we don't need to validate the data from our API." How would you answer?

## Solutions

### Exercise 1

- a) `15`. Both values are numbers.
- b) `105`. One value is text, so `+` joins them.
- c) `50`. The `*` operator only works with numbers, so JavaScript converts `"10"` first. TypeScript would reject this line.

### Exercise 2

- a) **Yes:** `Expected 2 arguments, but got 1.`
- b) **No.** Both are valid numbers. A test can find this one.
- c) **Yes**, if `user` has a type that contains `email`.
- d) **No.** The data arrives while the program is running.

### Exercise 3

```ts
type Book = {
  title: string;
  price: number;
};

function applyDiscount(book: Book, percent: number): number {
  return book.price - (book.price * percent) / 100;
}

const book: Book = { title: "Clean Code", price: 40 };

console.log(applyDiscount(book, 10));
```

Expected output:

```text
36
```

The two rejected calls:

- `applyDiscount(book, "10%")` sends text where a number is required.
- `applyDiscount({ title: "Clean Code" }, 10)` sends an object without a `price`.

In plain JavaScript, both calls print `NaN`, which means "Not a Number", and the program continues. TypeScript finds both before you run anything.

### Exercise 4

A good answer: "Types describe what we **expect** the API to send. They are removed before the program runs, so they can't check what it **really** sends. We still need to validate data that comes from outside."
