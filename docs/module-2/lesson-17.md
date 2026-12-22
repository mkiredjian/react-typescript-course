# Lesson 17: Conditions and the ternary operator

Module 2, Chapter 3. The goal is to make decisions in code, and to learn the short forms that JSX needs.

## `if`, `else if` and `else`

```js
function getShipping(total) {
  if (total >= 100) {
    return "Free shipping";
  } else if (total >= 50) {
    return "Shipping: $5";
  } else {
    return "Shipping: $10";
  }
}

console.log(getShipping(120));
console.log(getShipping(70));
console.log(getShipping(20));
```

Expected output:

```text
Free shipping
Shipping: $5
Shipping: $10
```

JavaScript checks the conditions from top to bottom and stops at the first true one. For 120, the second condition is also true, but it is never checked.

## Comparing and combining

| Operator | Meaning |
| --- | --- |
| `===`, `!==` | Equal, not equal |
| `>`, `>=`, `<`, `<=` | Greater, less |
| `&&` | And: both must be true |
| `\|\|` | Or: at least one must be true |
| `!` | Not: turns true into false |

```js
const age = 25;
const hasTicket = true;

console.log(age >= 18 && hasTicket);
console.log(age < 18 || hasTicket);
console.log(!hasTicket);
```

Expected output:

```text
true
true
false
```

## Truthy and falsy

In JavaScript, **any** value can be used as a condition. Java allows only booleans.

These values count as false. They are called **falsy**:

| Falsy value | Meaning |
| --- | --- |
| `false` | False |
| `0` (also `-0` and `0n`) | Zero |
| `""` | Empty text |
| `null`, `undefined` | No value |
| `NaN` | Not a number |

Everything else is **truthy**, including `"0"`, `"false"`, `[]` and `{}`.

```js
console.log(Boolean(""));
console.log(Boolean("Anna"));
console.log(Boolean(0));
console.log(Boolean([]));
```

Expected output:

```text
false
true
false
true
```

## The ternary operator

The **ternary operator** chooses between two values:

```text
condition ? valueIfTrue : valueIfFalse
```

```js
const isLoggedIn = true;
const label = isLoggedIn ? "Log out" : "Log in";

console.log(label);
```

Expected output:

```text
Log out
```

**Why is it so important?** Inside JSX braces you can only write an **expression**: code that produces a value. `if` is a **statement**: it does something, but it isn't a value. The ternary is an expression.

Don't put one ternary inside another. This is hard to read:

```js
const total = 70;
const label = total >= 100 ? "Free" : total >= 50 ? "$5" : "$10";
```

Use `if` in a small function instead, like `getShipping` above.

## `&&` as a short condition

`&&` returns the first falsy value it finds, or else the last value:

```js
console.log(true && "Show this");
console.log(false && "Show this");
console.log(0 && "Show this");
```

Expected output:

```text
Show this
false
0
```

React uses this trick to show something only when a condition is true. Look carefully at the last line: the result is `0`, not `false`.

## Return early

Deeply nested conditions are hard to follow.

**Original:**

```js
function checkOrder(order) {
  if (order) {
    if (order.items > 0) {
      return "Order is ready";
    } else {
      return "Cart is empty";
    }
  } else {
    return "No order";
  }
}
```

**Improved:**

```js
function checkOrder(order) {
  if (!order) return "No order";
  if (order.items === 0) return "Cart is empty";

  return "Order is ready";
}

console.log(checkOrder(null));
console.log(checkOrder({ items: 0 }));
console.log(checkOrder({ items: 2 }));
```

Expected output:

```text
No order
Cart is empty
Order is ready
```

**The difference:** special cases leave the function first, so the main path has no nesting. React components often start in the same way: `if (isLoading) return <p>Loading...</p>;`

## How you will use this in React

```jsx
<p>{isLoggedIn ? "Welcome back" : "Please log in"}</p>
{items.length > 0 && <p>You have {items.length} items</p>}
```

**A famous bug:** `{items.length && <p>...</p>}` shows a **0** on the page when the list is empty. The result of `0 && ...` is `0`, and React shows numbers. Write a real condition: `items.length > 0`.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `if (x = 5)` | One `=` assigns a value. Use `===`. |
| `if (age > 18 && < 65)` | Repeat the name: `age > 18 && age < 65` |
| `if (list)` to check for elements | Use `list.length > 0` |

## Exercises

**Exercise 1.** Truthy or falsy: `"0"`, `0`, `" "` (a space), `null`, `{}`?

**Exercise 2 (coding).** Write the text `1 item` or `5 items` for any count, using a ternary.

**Exercise 3 (coding).** Write `getGrade(score)`: 90 or more is `A`, 75 or more is `B`, everything else is `C`. Scores under 0 or over 100 return `Invalid`.

## Solutions

**Exercise 1.** Truthy, falsy, truthy, falsy, truthy. A space is a character, so the text isn't empty.

**Exercise 2**

```js
const formatCount = (count) => `${count} ${count === 1 ? "item" : "items"}`;

console.log(formatCount(1));
console.log(formatCount(5));
```

Expected output:

```text
1 item
5 items
```

**Exercise 3**

```js
function getGrade(score) {
  if (score < 0 || score > 100) return "Invalid";
  if (score >= 90) return "A";
  if (score >= 75) return "B";
  return "C";
}

console.log(getGrade(95), getGrade(80), getGrade(40), getGrade(150));
```

Expected output:

```text
A B C Invalid
```

The invalid case comes first. Otherwise 150 would receive an `A`.
