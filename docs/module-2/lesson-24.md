# Lesson 24: Modules with import and export

Module 2, Chapter 5. The goal is to split code into files. Every React component lives in a module.

## Why modules?

One file with 5,000 lines is impossible to maintain. A **module** is simply a file that shares some of its code with other files. Everything else in the file stays private.

- `export` makes something available to other files.
- `import` uses something from another file.

## Named exports

Create two files in the same folder:

```js
// math.js
export const taxRate = 0.2;

export function addTax(price) {
  return price + price * taxRate;
}

function secret() {
  return "Only this file can use me";
}
```

```js
// main.js
import { addTax, taxRate } from "./math.js";

console.log(taxRate);
console.log(addTax(100));
```

Run `node main.js`.

Expected output:

```text
0.2
120
```

- The braces list what you want. The names must match exactly.
- `./` means "in the same folder", and `../` means "one folder up".
- `secret` has no `export`, so other files can't use it.

You can change a name while importing: `import { addTax as withTax } from "./math.js"`.

## Default export

A file can have **one** default export: its main thing.

```js
// greet.js
export default function greet(name) {
  return `Hello, ${name}`;
}
```

```js
// app.js
import sayHello from "./greet.js";

console.log(sayHello("Anna"));
```

Expected output:

```text
Hello, Anna
```

There are no braces, and you choose the name yourself.

| | Named export | Default export |
| --- | --- | --- |
| How many per file | Any number | One |
| Import | `import { addTax } from ...` | `import anyName from ...` |
| Name | Must match | You choose it |
| Rename with `F2` | Changes all files | The imported name can be different in each file |

**Which is better?** Both are common. Named exports are safer, because a wrong name is an error. Many React projects use a default export for the component of a file, and so does this course. Helper functions use named exports. The important thing is to be consistent.

You can also mix them, as you sometimes see with React itself:

```js
import React, { useState } from "react";
```

In modern React you only need `import { useState } from "react"`.

## Importing from packages

| Import | Where it comes from |
| --- | --- |
| `from "react"` | An installed package in `node_modules` |
| `from "./Price"` | Your own file. Notice the dot. |

If you forget `./`, JavaScript looks for a package called `Price` and fails.

**File extensions:** Node.js needs the full name, `./math.js`. In a Vite project you can leave out `.ts` and `.tsx`, because Vite finds the file.

## A module runs only once

```js
// store.js
console.log("store.js is running");
export const items = [];
```

```js
// a.js
import { items } from "./store.js";
items.push("from a");
```

```js
// index.js
import "./a.js";
import { items } from "./store.js";

console.log(items);
```

Expected output:

```text
store.js is running
[ 'from a' ]
```

Two files import `store.js`, but it runs once, and both receive the **same** array. Remember this when you put a variable at the top of a component file: all components on the page share it.

## Old syntax

In older Node.js code you will see another system, **CommonJS**:

```js
const { addTax } = require("./math");
module.exports = { addTax };
```

Don't use it in React projects. Use `import` and `export`.

## How you will use this in React

```tsx
// src/ProductCard.tsx
import { useState } from "react";
import Price from "./Price";

type ProductCardProps = { name: string; amount: number };

function ProductCard({ name, amount }: ProductCardProps) {
  const [liked, setLiked] = useState(false);

  return (
    <article>
      <h2>{name}</h2>
      <Price amount={amount} />
      <button onClick={() => setLiked(!liked)}>{liked ? "Liked" : "Like"}</button>
    </article>
  );
}

export default ProductCard;
```

One component per file, with the same name as the file, makes everything easy to find.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `import { Price }` for a default export | Remove the braces |
| `from "Price"` | Use `./Price` |
| Two files that import each other | Move the shared code into a third file |
| `./price` for a file called `Price.tsx` | Match capital letters exactly. Windows ignores the difference, but Linux build servers don't, so the build can fail only online. |

## Exercises

**Exercise 1 (coding).** Create `text.js` with a named function `shout(text)`, which returns the text in capitals with `!`. Use it in `test.js`.

**Exercise 2.** Which import is correct for `export default function Header() {}`?

- a) `import { Header } from "./Header";`
- b) `import Header from "./Header";`

**Exercise 3.** The project works on Windows, but the build on Linux says it can't find `./productcard`. The file is `ProductCard.tsx`. What is wrong?

## Solutions

**Exercise 1**

```js
// text.js
export function shout(text) {
  return `${text.toUpperCase()}!`;
}
```

```js
// test.js
import { shout } from "./text.js";

console.log(shout("hello"));
```

Expected output:

```text
HELLO!
```

**Exercise 2.** b), because it is a default export.

**Exercise 3.** The capital letters don't match. Write `./ProductCard`.
