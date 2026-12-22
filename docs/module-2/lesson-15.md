# Lesson 15: Functions and arrow functions

Module 2, Chapter 2. The goal is to write functions in every form that React uses. Components, event handlers and hooks are all functions.

## What is a function?

A **function** is a named piece of work that you can run many times.

```js
function getTotal(price, quantity) {
  return price * quantity;
}

console.log(getTotal(20, 3));
console.log(getTotal(5, 4));
```

Expected output:

```text
60
20
```

- `price` and `quantity` are **parameters**: names for the values the function receives.
- `20` and `3` are **arguments**: the real values you send.
- `return` sends the result back and ends the function.

### Without `return`

```js
function add(a, b) {
  a + b;
}

console.log(add(2, 3));
```

Expected output:

```text
undefined
```

The function calculates 5, but never returns it. This mistake is very common in React.

## Arrow functions

An **arrow function** is a shorter way to write a function:

```js
const addLong = (a, b) => {
  return a + b;
};

const addShort = (a, b) => a + b;

console.log(addLong(2, 3), addShort(2, 3));
```

Expected output:

```text
5 5
```

**With braces, you must write `return`. Without braces, the result is returned automatically.**

| Form | Example |
| --- | --- |
| No parameters | `() => 42` |
| One parameter | `(x) => x * 2` |
| Several lines | `(x) => { const y = x * 2; return y; }` |
| Returning an object | `(name) => ({ name })` |

The last form needs parentheses. Otherwise JavaScript thinks the braces are a block of code:

```js
const wrong = (name) => { name };
const right = (name) => ({ name });

console.log(wrong("Anna"));
console.log(right("Anna"));
```

Expected output:

```text
undefined
{ name: 'Anna' }
```

Arrow functions look like Java lambdas, but you can store them in a `const` without a special interface.

### Which one should you use?

Both work. A common style, which this course follows:

- `function` for components and larger functions.
- Arrow functions for short functions that you pass to other functions.

There is one technical difference: arrow functions don't have their own `this`. In modern React you rarely use `this`, so it seldom matters.

## Default values

```js
function greet(name = "guest") {
  return `Hello, ${name}`;
}

console.log(greet("Anna"));
console.log(greet());
```

Expected output:

```text
Hello, Anna
Hello, guest
```

The default is used when the argument is missing or `undefined`.

JavaScript doesn't check the number of arguments. Missing ones are `undefined`, and extra ones are ignored. TypeScript adds that check.

## Functions are values

You can store a function, or pass it to another function. A function that you pass is called a **callback**, because it will be "called back" later.

```js
function repeat(times, action) {
  for (let i = 1; i <= times; i++) {
    action(i);
  }
}

repeat(3, (number) => console.log(`Step ${number}`));
```

Expected output:

```text
Step 1
Step 2
Step 3
```

`repeat` doesn't know what `action` does. It only calls it.

### `save` or `save()`?

This difference is essential:

```js
function save() {
  return "Saved";
}

console.log(typeof save);
console.log(typeof save());
```

Expected output:

```text
function
string
```

- `save` is the function itself, like a recipe.
- `save()` runs it now and gives the result, like the finished cake.

## How you will use this in React

```jsx
<button onClick={save}>Save</button>
<button onClick={() => deleteItem(5)}>Delete</button>
```

- The first button gives React the function. React calls it after a click.
- The second needs an argument, so we wrap the call in an arrow function.
- `onClick={save()}` is a mistake. It runs `save` immediately while the page renders, not after a click.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| Forgetting `return` after adding braces | `(x) => { return x * 2; }` |
| `() => { name: "Anna" }` to return an object | Add parentheses: `() => ({ name: "Anna" })` |
| Passing `save()` where a callback is needed | Pass `save` |

## Exercises

**Exercise 1 (coding).** Write `isAdult`, which receives an age and returns `true` if it is 18 or more. Write it as a one-line arrow function.

**Exercise 2.** Find the mistake:

```js
const double = (n) => { n * 2 };
console.log(double(4));
```

**Exercise 3 (coding).** Write `applyTwice(value, fn)`, which calls `fn` with the value, then calls `fn` again with the result.

## Solutions

**Exercise 1**

```js
const isAdult = (age) => age >= 18;

console.log(isAdult(20), isAdult(15));
```

Expected output:

```text
true false
```

`age >= 18` is already `true` or `false`, so you don't need an `if`.

**Exercise 2.** It prints `undefined`, because the function has braces but no `return`. Write `(n) => n * 2`.

**Exercise 3**

```js
const applyTwice = (value, fn) => fn(fn(value));

console.log(applyTwice(3, (n) => n * 2));
```

Expected output:

```text
12
```
