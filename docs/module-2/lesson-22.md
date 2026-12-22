# Lesson 22: Immutability

Module 2, Chapter 4. The goal is to update data without changing the original. **If you remember one lesson from this module, choose this one.** Many React bugs come from breaking this rule.

## What is immutability?

**Immutable** means "cannot be changed". In React, we treat objects and arrays *as if* they were immutable: we don't change them, we create a new version.

- **Mutation:** changing the original. Like writing on the only copy of a document.
- **Immutable update:** making a changed copy. Like saving a new version and keeping the old one.

## Why does React need this?

React decides whether something changed by comparing addresses (Lesson 12):

```js
const oldState = { count: 0 };

const mutated = oldState;
mutated.count = 1;
console.log(mutated === oldState);

const updated = { ...oldState, count: 2 };
console.log(updated === oldState);
```

Expected output:

```text
true
false
```

- After the mutation, it is still the same object. React says "nothing changed" and doesn't update the screen.
- The new object has a new address, so React knows it must render.

Comparing one address is very fast. Checking every property inside a large object would be slow.

### Watch: mutation versus a new object

<video controls preload="metadata" playsinline width="100%" poster="/videos/lesson-22-demo-1.jpg" src="/videos/lesson-22-demo-1.mp4"></video>

*No sound. The explanations are written on the screen.*

## Arrays: the safe versions

| Task | Changes the original ❌ | Creates a new array ✅ |
| --- | --- | --- |
| Add at the end | `push` | `[...items, newItem]` |
| Add at the start | `unshift` | `[newItem, ...items]` |
| Remove | `splice`, `pop`, `shift` | `items.filter(...)` |
| Change one element | `items[0] = x` | `items.map(...)` |
| Sort | `sort` | `toSorted` |
| Reverse | `reverse` | `toReversed` |

### Add, change and remove

```js
const tasks = [
  { id: 1, title: "Learn JS", done: false },
  { id: 2, title: "Learn React", done: false },
];

const added = [...tasks, { id: 3, title: "Build an app", done: false }];

const completed = tasks.map((task) =>
  task.id === 1 ? { ...task, done: true } : task,
);

const removed = tasks.filter((task) => task.id !== 2);

console.log(added.length);
console.log(completed[0].done, tasks[0].done);
console.log(removed.length);
console.log(tasks.length);
```

Expected output:

```text
3
true false
1
2
```

**How changing one element works:**

1. `map` visits every task.
2. If this is the task we want, return a **new** object with `done: true`.
3. Otherwise, return the same task without changes.

You will write this pattern in every React app, so learn it well.

## Nested objects: copy each level that you change

```js
const user = {
  name: "Anna",
  address: { city: "Yerevan", street: "Main" },
};

const moved = {
  ...user,
  address: { ...user.address, city: "Beirut" },
};

console.log(moved.address);
console.log(user.address.city);
```

Expected output:

```text
{ city: 'Beirut', street: 'Main' }
Yerevan
```

Read it from the outside to the inside: copy the user, but give it a new address. That address is a copy of the old address with a new city.

**If you forget the inner spread**, you lose data:

```js
const user = { name: "Anna", address: { city: "Yerevan", street: "Main" } };
const wrong = { ...user, address: { city: "Beirut" } };

console.log(wrong.address.street);
```

Expected output:

```text
undefined
```

**Is your state nested very deeply?** Then the better solution is usually a simpler structure. You will also see `structuredClone(object)`, which copies every level. It works, but it copies much more than you need, so prefer the spread pattern for state.

## Before and after

**Original:** this function changes the list that it receives.

```js
function addItem(cart, item) {
  cart.push(item);
  return cart;
}
```

**Improved:**

```js
function addItem(cart, item) {
  return [...cart, item];
}

const cart = ["Mouse"];
const newCart = addItem(cart, "Laptop");

console.log(cart);
console.log(newCart);
```

Expected output:

```text
[ 'Mouse' ]
[ 'Mouse', 'Laptop' ]
```

**The difference:** the caller's `cart` stays as it was. A function that only uses its inputs and changes nothing outside itself is called a **pure function**. Pure functions are easy to test, and React components should be pure too.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `items.push(x); setItems(items);` | `setItems([...items, x])` |
| `user.name = "Ben"; setUser(user);` | `setUser({ ...user, name: "Ben" })` |
| `setItems(items.sort())` | `setItems(items.toSorted())` |
| Forgetting the inner spread | Copy each level that you change |

## Exercises

**Exercise 1.** Which of these change the original array: `map`, `push`, `filter`, `sort`, `slice`, `splice`?

**Exercise 2 (coding).** Increase the quantity of the product with id 2 by 1, without mutation:

```js
const cart = [
  { id: 1, quantity: 1 },
  { id: 2, quantity: 3 },
];
```

**Exercise 3 (coding).** Turn on `email` in this object without mutation:

```js
const settings = {
  theme: "dark",
  notifications: { email: false, sms: true },
};
```

## Solutions

**Exercise 1.** `push`, `sort` and `splice` change it. `slice` and `splice` have similar names, but `slice` only copies.

**Exercise 2**

```js
const cart = [
  { id: 1, quantity: 1 },
  { id: 2, quantity: 3 },
];

const updated = cart.map((item) =>
  item.id === 2 ? { ...item, quantity: item.quantity + 1 } : item,
);

console.log(updated[1].quantity, cart[1].quantity);
console.log(updated[0] === cart[0]);
```

Expected output:

```text
4 3
true
```

The last line shows a benefit: unchanged items are still the same objects, so React can skip work for them. Module 6 uses this.

**Exercise 3**

```js
const settings = {
  theme: "dark",
  notifications: { email: false, sms: true },
};

const updated = {
  ...settings,
  notifications: { ...settings.notifications, email: true },
};

console.log(updated.notifications);
console.log(settings.notifications.email);
```

Expected output:

```text
{ email: true, sms: true }
false
```
