# Lesson 13: Strings and template literals

Module 2, Chapter 1. The goal is to work with text and to build text from values.

## Three ways to write text

```js
const a = "double quotes";
const b = 'single quotes';
const c = `backticks`;

console.log(a, b, c);
```

Expected output:

```text
double quotes single quotes backticks
```

Double and single quotes work the same way. Choose one style, and Prettier will keep it consistent. **Backticks** are different: they create a **template literal**.

On many keyboards, the backtick is on the key to the left of `1`.

## Why template literals?

Joining text with `+` becomes hard to read:

```js
const name = "Anna";
const items = 3;

console.log("Hello " + name + ", you have " + items + " items.");
console.log(`Hello ${name}, you have ${items} items.`);
```

Expected output:

```text
Hello Anna, you have 3 items.
Hello Anna, you have 3 items.
```

Inside backticks, `${...}` inserts any JavaScript expression:

```js
const price = 20;
const quantity = 3;

console.log(`Total: $${price * quantity}`);
console.log(`Status: ${quantity > 0 ? "available" : "sold out"}`);
```

Expected output:

```text
Total: $60
Status: available
```

- In `$${...}`, the first `$` is a normal dollar sign. The second one starts the insertion.
- `condition ? a : b` chooses one of two values. Lesson 17 explains it.

Template literals can also contain several lines:

```js
const message = `Dear Anna,
Your order is ready.`;

console.log(message);
```

Expected output:

```text
Dear Anna,
Your order is ready.
```

## Useful string methods

A **method** is a function that belongs to a value.

```js
const email = "  Anna@Example.com ";
const clean = email.trim().toLowerCase();

console.log(clean);
console.log(clean.length);
console.log(clean.includes("@"));
console.log(clean.startsWith("anna"));
console.log(clean.split("@"));
console.log("2026-12-22".replaceAll("-", "/"));
console.log("7".padStart(2, "0"));
```

Expected output:

```text
anna@example.com
16
true
true
[ 'anna', 'example.com' ]
2026/12/22
07
```

| Method | What it does |
| --- | --- |
| `trim()` | Removes spaces at the start and end |
| `toLowerCase()` | Changes to small letters |
| `length` | The number of characters. It is a property, so it has no parentheses. |
| `includes(x)` | Checks whether the text contains `x` |
| `split(x)` | Cuts the text into an array |
| `replaceAll(a, b)` | Replaces every `a` with `b` |
| `padStart(n, x)` | Fills the start until the text is `n` characters long |

## Strings never change

Methods return a **new** text. The original stays the same:

```js
const word = "react";
word.toUpperCase();
console.log(word);

const upper = word.toUpperCase();
console.log(upper);
```

Expected output:

```text
react
REACT
```

## Numbers and text

Values from input fields are text, so convert them before you calculate:

```js
const input = "25";

console.log(input + 5);
console.log(Number(input) + 5);
console.log(Number("abc"));
console.log((19.5).toFixed(2));
```

Expected output:

```text
255
30
NaN
19.50
```

- `Number(input)` converts text to a number.
- `NaN` means "Not a Number". Test for it with `Number.isNaN(value)`.
- `toFixed(2)` returns **text** with two decimals. Use it only to show a value, not to calculate.

## How you will use this in React

```jsx
<img src={`/images/${product.id}.jpg`} alt={`Photo of ${product.name}`} />
<button className={`tab ${isActive ? "active" : ""}`}>Home</button>
```

Template literals build addresses, descriptions and CSS class names.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `"Hello ${name}"` prints `${name}` | Use backticks, not quotes |
| Calling `text.trim()` and ignoring the result | Store the result: `const clean = text.trim()` |
| `"5" + 5` gives `"55"` | Convert with `Number(...)` first |

## Exercises

**Exercise 1 (coding).** Given `firstName = "anna"`, print `Anna`. Hint: `text[0]` is the first character, and `text.slice(1)` is everything after it.

**Exercise 2 (coding).** Write the text `Order #0042: $19.90` from the values `42` and `19.9`.

**Exercise 3 (coding).** Check whether `" JavaScript and React "` contains the word `react`. Capital letters must not matter.

## Solutions

**Exercise 1**

```js
const firstName = "anna";
const result = firstName[0].toUpperCase() + firstName.slice(1);

console.log(result);
```

Expected output:

```text
Anna
```

**Exercise 2**

```js
const id = 42;
const price = 19.9;

console.log(`Order #${String(id).padStart(4, "0")}: $${price.toFixed(2)}`);
```

Expected output:

```text
Order #0042: $19.90
```

`padStart` belongs to text, so `String(id)` converts the number first.

**Exercise 3**

```js
const text = " JavaScript and React ";

console.log(text.toLowerCase().includes("react"));
```

Expected output:

```text
true
```

This is exactly how a simple search box works.
