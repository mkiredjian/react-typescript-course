# Lesson 11: Variables with let, const and var

Module 2, Chapter 1. The goal is to store values correctly and to know why `const` is the normal choice in React.

::: tip How to run the examples in Module 2
Put the code in `C:\dev\practice\test.js` and run `node test.js`. We use plain JavaScript here, so you can learn the language itself before adding types in Module 3.
:::

## What is a variable?

A **variable** is a name for a value. Instead of repeating `0.2` in ten places, you write `taxRate`.

JavaScript has three keywords for creating one:

| Keyword | Can you assign a new value? | Where does it exist? | Use it? |
| --- | --- | --- | --- |
| `const` | No | Inside its block | **Yes, by default** |
| `let` | Yes | Inside its block | When the value must change |
| `var` | Yes | Inside its whole function | No, only in old code |

A **block** is the code between `{` and `}`.

## `const`: the normal choice

```js
const taxRate = 0.2;
const price = 100;
const total = price + price * taxRate;

console.log(total);
```

Expected output:

```text
120
```

If you try to assign a new value, JavaScript stops:

```js
const city = "Yerevan";
city = "Beirut";
```

```text
TypeError: Assignment to constant variable.
```

**Why is this useful?** When you see `const`, you know that the name always refers to the same value. There is less to keep in your head.

## `let`: when the value must change

```js
let attempts = 0;

attempts = attempts + 1;
attempts += 1;
attempts++;

console.log(attempts);
```

Expected output:

```text
3
```

The three middle lines all do the same thing: they add 1.

## `const` doesn't freeze objects

This surprises almost everybody:

```js
const user = { name: "Anna" };

user.name = "Maria";

console.log(user.name);
```

Expected output:

```text
Maria
```

`const` protects the **name**, not the content. `user` must always refer to the same object, but the inside of that object can change. In Java, a `final` reference works the same way.

## Why not `var`?

`var` ignores blocks, so a variable can escape from the place where you created it:

```js
if (true) {
  var oldStyle = "I escaped";
  const modern = "I stay here";
}

console.log(oldStyle);
console.log(typeof modern);
```

Expected output:

```text
I escaped
undefined
```

`typeof` gives the type of a value as text. Here it says `undefined`, because `modern` doesn't exist outside the block.

You will still see `var` in old code, but don't write it.

## How you will use this in React

```jsx
const [count, setCount] = useState(0);
```

`count` is a `const`, even though the counter changes. Each render calls the component function again and creates a **new** `count` constant. That is also why `count = count + 1` is an error in React.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| Using `let` everywhere | Start with `const`. Change it to `let` only when you need to. |
| `const total;` without a value | `const` needs a value immediately |
| Believing that `const` protects an object's content | It protects only the name |

## Exercises

**Exercise 1.** Choose `const` or `let`: a user's birth date, a loop counter, an API address, the current score in a game.

**Exercise 2.** What does this print?

```js
const cart = { items: 1 };
cart.items = 5;
let copy = cart.items;
copy = 10;
console.log(cart.items, copy);
```

**Exercise 3 (coding).** Calculate the price of 3 products at $15 each, then subtract a $5 discount. Use only `const`.

## Solutions

**Exercise 1.** `const` for the birth date and the API address. `let` for the counter and the score.

**Exercise 2.** It prints `5 10`. `copy` received the number 5. Changing `copy` later doesn't affect `cart`.

**Exercise 3.**

```js
const price = 15;
const quantity = 3;
const discount = 5;
const total = price * quantity - discount;

console.log(total);
```

Expected output:

```text
40
```
