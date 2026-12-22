# Lesson 26: async/await and error handling

Module 2, Chapter 5. The goal is to write asynchronous code that reads like normal code, and to handle errors properly.

## Why async/await?

Long chains of `.then` are hard to read. `async` and `await` are a simpler way to use the **same promises**.

**With `.then`:**

```js
function showUser() {
  return loadUser(1).then((user) => {
    console.log(user.name);
  });
}
```

**With `async`/`await`:**

```js
async function showUser() {
  const user = await loadUser(1);
  console.log(user.name);
}
```

- `await` waits for the promise and gives you its value.
- `async` is required on a function that uses `await`.

Only this function waits. The rest of the page keeps working.

## A complete example

```js
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function makeCoffee() {
  console.log("Start");
  await wait(100);
  console.log("Coffee is ready");
  return "coffee";
}

const result = makeCoffee();
console.log("Meanwhile...");

console.log(await result);
```

Expected output:

```text
Start
Meanwhile...
Coffee is ready
coffee
```

**What to notice:**

1. `makeCoffee()` starts immediately and prints `Start`.
2. At `await`, the function pauses, and the code outside continues.
3. **An `async` function always returns a promise**, even though we wrote `return "coffee"`. That is why we need `await result`.

`await` outside a function works in modules. In a normal function, add `async`.

### Watch: the order of asynchronous code

<video controls preload="metadata" playsinline width="100%" poster="/videos/lesson-26-demo-1.jpg" src="/videos/lesson-26-demo-1.mp4"></video>

*No sound. The explanations are written on the screen.*

## Handling errors with try/catch

`try/catch` works as in Java: try something, and catch the error if it fails.

```js
async function loadUser(id) {
  if (id !== 1) {
    throw new Error("User not found");
  }
  return { name: "Anna" };
}

async function showUser(id) {
  try {
    const user = await loadUser(id);
    console.log(user.name);
  } catch (error) {
    console.log(`Error: ${error.message}`);
  } finally {
    console.log("Hide the loading message");
  }
}

await showUser(1);
await showUser(2);
```

Expected output:

```text
Anna
Hide the loading message
Error: User not found
Hide the loading message
```

- `throw new Error(...)` creates an error and stops the function.
- When a line in `try` fails, JavaScript jumps directly to `catch`.
- `finally` runs in both cases.

JavaScript has no checked exceptions. Nothing tells you that a function can fail, so you must think about it yourself.

### The missing `await`

```js
async function fail() {
  throw new Error("Broken");
}

async function test() {
  try {
    await fail();
  } catch {
    console.log("Caught");
  }
}

await test();
```

Expected output:

```text
Caught
```

If you remove `await` before `fail()`, `catch` **doesn't** catch the error. The `try` block finishes before the promise fails.

### Don't hide errors

**Bad:**

```js
try {
  await saveOrder();
} catch {}
```

The order isn't saved, and nobody knows. Always do something useful: tell the user, write it to the console, or `throw` it again so that other code can handle it.

## One after another, or together?

```js
const load = (name, ms) =>
  new Promise((resolve) => setTimeout(() => resolve(name), ms));

const user = await load("Anna", 100);
const orders = await load("3 orders", 100);
console.log(user, orders);

const [user2, orders2] = await Promise.all([
  load("Ben", 100),
  load("5 orders", 100),
]);
console.log(user2, orders2);
```

Expected output:

```text
Anna 3 orders
Ben 5 orders
```

The first version takes about 200 ms, because the second request starts only after the first one finishes. `Promise.all` needs about 100 ms.

Use separate `await` lines only when the second step **needs** the result of the first.

### `await` and lists

`forEach` doesn't wait for asynchronous functions. Use `for...of` to work one by one, or `Promise.all` with `map` to work together:

```js
const double = async (n) => n * 2;

const results = await Promise.all([1, 2, 3].map((n) => double(n)));

console.log(results);
```

Expected output:

```text
[ 2, 4, 6 ]
```

## How you will use this in React

```jsx
async function handleSubmit() {
  try {
    setIsSaving(true);
    await saveProfile(form);
    setMessage("Saved");
  } catch {
    setMessage("Could not save. Please try again.");
  } finally {
    setIsSaving(false);
  }
}
```

An event handler can be `async`. A component itself can't be `async` in a browser app, and neither can the function you give directly to `useEffect`. Module 5 shows the correct pattern.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| Forgetting `await` | You get a promise instead of the value |
| `await` inside `forEach` | Use `for...of` or `Promise.all` |
| An empty `catch` | Show or report the error |

## Exercises

**Exercise 1.** What does this print?

```js
async function getNumber() {
  return 5;
}
console.log(getNumber() + 1);
```

**Exercise 2 (coding).** Rewrite this with `async`/`await` and `try/catch`:

```js
loadUser(1)
  .then((user) => loadOrders(user.id))
  .then((orders) => console.log(orders.length))
  .catch(() => console.log("Failed"));
```

**Exercise 3 (coding).** Write `retry(fn)`. It calls the asynchronous function `fn`, and tries **one** more time if it fails.

## Solutions

**Exercise 1.** It prints `[object Promise]1`. The function returns a promise, and `+` turns it into text. You need `(await getNumber()) + 1`.

**Exercise 2**

```js
const loadUser = async (id) => ({ id });
const loadOrders = async (userId) => ["Mouse", "Desk"];

async function showOrders() {
  try {
    const user = await loadUser(1);
    const orders = await loadOrders(user.id);
    console.log(orders.length);
  } catch {
    console.log("Failed");
  }
}

await showOrders();
```

Expected output:

```text
2
```

Here the two steps must run one after the other, because the second needs `user.id`.

**Exercise 3**

```js
async function retry(fn) {
  try {
    return await fn();
  } catch {
    return await fn();
  }
}

let calls = 0;
const unstable = async () => {
  calls++;
  if (calls === 1) throw new Error("Network problem");
  return "Success";
};

console.log(await retry(unstable), calls);
```

Expected output:

```text
Success 2
```

If the second attempt also fails, the error goes to the caller, which is correct.
