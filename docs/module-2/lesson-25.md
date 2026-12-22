# Lesson 25: Promises

Module 2, Chapter 5. The goal is to understand work that finishes later, such as loading data from a server.

## The problem: waiting

A server may need half a second to answer. If JavaScript simply waited, the page would freeze: no clicks, no scrolling.

So JavaScript starts the work, **continues with the rest of the code**, and handles the result when it arrives. This is called **asynchronous** code. The opposite, one step after another, is **synchronous**.

```js
console.log("1. Order coffee");

setTimeout(() => {
  console.log("3. Coffee is ready");
}, 1000);

console.log("2. Read the news");
```

Expected output:

```text
1. Order coffee
2. Read the news
3. Coffee is ready
```

`setTimeout` runs a function after a delay, here 1000 milliseconds. The last line of the code didn't wait for it.

**Java developers:** your JavaScript code normally runs on one thread. The browser does the waiting, and your callback runs when the thread is free.

## What is a promise?

A **promise** is an object that represents a result you will receive later.

It is like the ticket you get in a restaurant. You don't have the food yet, but you have something that stands for it. Later you get either the food or an apology.

| State | Meaning |
| --- | --- |
| **Pending** | Still waiting |
| **Fulfilled** | Success: there is a value |
| **Rejected** | Failure: there is an error |

A promise can leave the pending state only once. In Java, the closest idea is `CompletableFuture`.

## Using a promise

First we write a function that imitates a slow server:

```js
function loadUser(id) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (id === 1) {
        resolve({ id: 1, name: "Anna" });
      } else {
        reject(new Error("User not found"));
      }
    }, 100);
  });
}

loadUser(1)
  .then((user) => console.log(user.name))
  .catch((error) => console.log(error.message))
  .finally(() => console.log("Finished"));
```

Expected output:

```text
Anna
Finished
```

**Line by line:**

1. `new Promise(...)` creates a promise. It gives you two functions.
2. `resolve(value)` means success.
3. `reject(error)` means failure.
4. `.then(...)` runs after success and receives the value.
5. `.catch(...)` runs after a failure and receives the error.
6. `.finally(...)` runs in both cases. It is useful for hiding a loading message.

You rarely write `new Promise` yourself. Usually you receive promises from tools such as `fetch`.

## Chaining

`.then` returns a new promise, so you can connect several steps:

```js
Promise.resolve(5)
  .then((number) => number * 2)
  .then((number) => number + 1)
  .then((number) => console.log(number));
```

Expected output:

```text
11
```

`Promise.resolve(5)` creates a promise that is already successful. The value that you return from one step arrives in the next.

One `.catch` at the end handles an error from any step before it.

## Several promises at once

```js
const wait = (ms, value) =>
  new Promise((resolve) => setTimeout(() => resolve(value), ms));

Promise.all([wait(200, "user"), wait(100, "orders")]).then((results) => {
  console.log(results);
});
```

Expected output:

```text
[ 'user', 'orders' ]
```

- Both start at the same time, so the total is about 200 ms, not 300.
- The results keep the order of the list, not the order of finishing.
- If **one** fails, `Promise.all` fails. `Promise.allSettled` waits for all of them and tells you what happened to each.

## How you will use this in React

Loading data always creates three situations, and your component must show each one:

| Promise state | What the user sees |
| --- | --- |
| Pending | "Loading..." |
| Fulfilled | The data |
| Rejected | An error message and a "Try again" button |

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `const user = loadUser(1); user.name` is `undefined` | `user` is a promise, not the result. Use `.then` or `await`. |
| Forgetting `return` in a `.then` with braces | The next step receives `undefined` |
| No `.catch` | The error is never handled, and the user sees nothing |

## Exercises

**Exercise 1.** In which order are the letters printed?

```js
console.log("A");
Promise.resolve().then(() => console.log("B"));
console.log("C");
```

**Exercise 2 (coding).** Write `wait(ms)`, which returns a promise that succeeds after the given time. Use it to print `Done` after 200 ms.

**Exercise 3.** You need a user and a list of countries, and they don't depend on each other. Should you load them one after the other?

## Solutions

**Exercise 1.** `A`, `C`, `B`. A promise callback always runs after the current code has finished, even if the promise is already successful.

**Exercise 2**

```js
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

wait(200).then(() => console.log("Done"));
```

Expected output:

```text
Done
```

**Exercise 3.** No. Use `Promise.all`, so that both load at the same time and the user waits less.
