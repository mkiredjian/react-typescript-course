# Lesson 16: Scope and closures

Module 2, Chapter 2. The goal is to know where a variable can be used, and how functions remember values. This lesson explains many confusing React bugs. It also reviews Chapter 2.

## What is scope?

**Scope** is the part of the code where a variable exists.

```js
const appName = "Shop";

function showUser() {
  const userName = "Anna";
  console.log(appName, userName);
}

showUser();
console.log(typeof userName);
```

Expected output:

```text
Shop Anna
undefined
```

- `appName` is outside, so the function can use it.
- `userName` is inside, so the outside code can't.

**The rule:** inner code can see outer variables. Outer code can't see inner variables. Imagine a building with one-way glass: from the inside you can look out, but nobody can look in.

### The same name twice

```js
const price = 100;

function showDiscount() {
  const price = 80;
  console.log(price);
}

showDiscount();
console.log(price);
```

Expected output:

```text
80
100
```

These are two different variables. The inner one hides the outer one, which is called **shadowing**. It is allowed, but different names are easier to read.

## What is a closure?

**A closure is a function that remembers the variables around the place where it was created**, even after that outer code has finished.

```js
function createCounter() {
  let count = 0;

  return () => {
    count = count + 1;
    return count;
  };
}

const counterA = createCounter();
const counterB = createCounter();

console.log(counterA());
console.log(counterA());
console.log(counterB());
```

Expected output:

```text
1
2
1
```

**Step by step:**

1. `createCounter()` creates a variable `count` and returns a function.
2. `createCounter` has finished, but the returned function still needs `count`, so JavaScript keeps it.
3. `counterA()` changes its own `count` to 1, then 2.
4. `counterB` came from a separate call, so it has its own `count`.

Think of a backpack. When a function is created, it packs the variables it needs and carries them wherever it goes.

**Java developers:** a lambda in Java can only use outer local variables that never change. JavaScript has no such limit. The function shares the real variable, not a copy.

### Watch: how a closure remembers

<video controls preload="metadata" playsinline width="100%" poster="/videos/lesson-16-demo-1.jpg" src="/videos/lesson-16-demo-1.mp4"></video>

*No sound. The explanations are written on the screen.*

## The stale closure: a famous React bug

React calls your component again for each render. Each call creates **new** variables, and functions remember the variables of **their own** render.

We can imitate this without React:

```js
function render(count) {
  return () => console.log(`I remember count = ${count}`);
}

const fromFirstRender = render(0);
const fromSecondRender = render(1);

fromFirstRender();
fromSecondRender();
```

Expected output:

```text
I remember count = 0
I remember count = 1
```

`fromFirstRender` will **always** remember 0. If a timer keeps using this old function, it works with an old value. This is called a **stale closure** ("stale" means no longer fresh, like old bread).

The same idea in a React component:

```jsx
function handleClick() {
  setCount(count + 1);
  setCount(count + 1);
}
```

If `count` is 0, both lines say `setCount(0 + 1)`. The result is 1, not 2, because `count` never changes inside one render. Module 4 shows the solution, `setCount((c) => c + 1)`.

## How you will use this in React

- Every event handler inside a component is a closure. That is how it can use props and state.
- Every custom hook uses closures.
- The dependency list of `useEffect` exists to avoid stale closures.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| Expecting an old function to see new values | Understand which render created it |
| Creating everything at the top of the file | Put a variable in the smallest scope that needs it |
| Forgetting `const` or `let` | JavaScript modules stop with an error. Always declare your variables. |

## Exercises

**Exercise 1.** What does this print, and why?

```js
function outer() {
  const message = "Hello";
  return () => message;
}
const message = "Goodbye";
console.log(outer()());
```

**Exercise 2 (coding).** Write `createMultiplier(factor)`, which returns a function. `createMultiplier(3)(5)` must return `15`.

**Exercise 3 (coding).** Write `createWallet(start)`, which returns an object with the functions `add(amount)` and `getBalance()`. Other code must not be able to change the balance directly.

## Solutions

**Exercise 1.** It prints `Hello`. The returned function remembers the `message` from the place where it was **created**, not from the place where it is called.

**Exercise 2**

```js
const createMultiplier = (factor) => (number) => number * factor;

const triple = createMultiplier(3);
console.log(triple(5));
console.log(createMultiplier(3)(5));
```

Expected output:

```text
15
15
```

`createMultiplier` returns a function that remembers `factor`.

**Exercise 3**

```js
function createWallet(start) {
  let balance = start;

  return {
    add: (amount) => {
      balance = balance + amount;
    },
    getBalance: () => balance,
  };
}

const wallet = createWallet(100);
wallet.add(50);

console.log(wallet.getBalance());
console.log(wallet.balance);
```

Expected output:

```text
150
undefined
```

`balance` is private, like a private field in Java, because only the two inner functions can reach it.

## Chapter 2 review

**Key takeaways**

- Functions are values. You can store them and pass them on.
- With braces, an arrow function needs `return`.
- `save` is a function, and `save()` is its result.
- A closure remembers the variables around the place where it was created.

**Terminology**

| Term | Meaning |
| --- | --- |
| Parameter / argument | The name in the function / the real value you send |
| Callback | A function that you give to other code |
| Scope | Where a variable exists |
| Closure | A function together with the variables it remembers |
| Stale closure | A function that remembers an old value |

**Knowledge assessment**

1. What does `const f = (x) => { x + 1 }` return for `f(1)`?
2. Why is `onClick={save()}` wrong?
3. Can code outside a function read its local variables?
4. Two counters come from two calls to `createCounter()`. Do they share a count?

::: details Show the answers
1. `undefined`, because `return` is missing.
2. It runs `save` during the render, not after the click.
3. No. Only code inside the function can.
4. No. Each call creates its own variable.
:::
