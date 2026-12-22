# Lesson 19: map, filter, reduce, find, some and every

Module 2, Chapter 3. The goal is to work with lists in the style that React uses every day. This lesson also reviews Chapter 3.

## Why not just use loops?

These methods say **what** you want, not **how** to do it. They also leave the original array unchanged, which React needs. If you know Java streams, you already know the idea.

| Method | Question it answers | Returns |
| --- | --- | --- |
| `map` | What does each element become? | A new array of the same length |
| `filter` | Which elements do I keep? | A new array, often shorter |
| `find` | Which element is the first match? | One element, or `undefined` |
| `some` | Does at least one match? | `true` or `false` |
| `every` | Do all match? | `true` or `false` |
| `reduce` | What single result do they make together? | Anything |

We use this list in each example:

```js
const products = [
  { id: 1, name: "Laptop", price: 900, inStock: true },
  { id: 2, name: "Mouse", price: 20, inStock: true },
  { id: 3, name: "Desk", price: 300, inStock: false },
];
```

## `map`: change every element

```js
const products = [
  { id: 1, name: "Laptop", price: 900 },
  { id: 2, name: "Mouse", price: 20 },
];

const names = products.map((product) => product.name);

console.log(names);
console.log(products.length);
```

Expected output:

```text
[ 'Laptop', 'Mouse' ]
2
```

`map` calls your function once for each element and collects the results. This is the method that shows lists in React.

## `filter`: keep some elements

```js
const products = [
  { id: 1, name: "Laptop", inStock: true },
  { id: 2, name: "Mouse", inStock: true },
  { id: 3, name: "Desk", inStock: false },
];

const available = products.filter((product) => product.inStock);
const withoutMouse = products.filter((product) => product.id !== 2);

console.log(available.map((p) => p.name));
console.log(withoutMouse.map((p) => p.name));
```

Expected output:

```text
[ 'Laptop', 'Mouse' ]
[ 'Laptop', 'Desk' ]
```

Your function returns `true` to keep an element. The second example is the standard way to **delete** an item in React: keep everything except that one.

## `find`: get one element

```js
const products = [
  { id: 1, name: "Laptop" },
  { id: 2, name: "Mouse" },
];

console.log(products.find((product) => product.id === 2));
console.log(products.find((product) => product.id === 99));
```

Expected output:

```text
{ id: 2, name: 'Mouse' }
undefined
```

Always think about the second case. The element may not exist.

## `some` and `every`: yes or no

```js
const products = [
  { price: 900, inStock: true },
  { price: 300, inStock: false },
];

console.log(products.some((product) => product.price > 500));
console.log(products.every((product) => product.inStock));
console.log([].every((product) => product.inStock));
```

Expected output:

```text
true
false
true
```

The last line often surprises people: `every` on an empty list is `true`, because there is no element that breaks the rule.

## `reduce`: combine everything into one result

`reduce` is the hardest one, so let's go slowly.

```js
const cart = [
  { price: 20, quantity: 2 },
  { price: 50, quantity: 1 },
];

const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

console.log(total);
```

Expected output:

```text
90
```

`reduce` takes two arguments: a function and a **starting value**, here `0`. The function receives the result so far (`sum`) and the current element (`item`), and returns the new result.

| Round | `sum` before | Calculation | `sum` after |
| --- | --- | --- | --- |
| 1 | 0 | 0 + 20 × 2 | 40 |
| 2 | 40 | 40 + 50 × 1 | 90 |

**Always give the starting value.** Without it, `reduce` uses the first element as the start, and fails on an empty array.

If a `reduce` becomes difficult to read, a `for...of` loop is perfectly fine.

## Sorting

`sort` changes the original array. Use `toSorted`, which returns a new one:

```js
const prices = [100, 20, 3];

console.log(prices.toSorted());
console.log(prices.toSorted((a, b) => a - b));
console.log(prices);
```

Expected output:

```text
[ 100, 20, 3 ]
[ 3, 20, 100 ]
[ 100, 20, 3 ]
```

- Without a function, values are sorted **as text**, and `"100"` comes before `"20"`.
- `a - b` sorts numbers from small to large, and `b - a` from large to small.
- For text, use `a.name.localeCompare(b.name)`.

## Joining the methods

```js
const products = [
  { name: "Laptop", price: 900, inStock: true },
  { name: "Mouse", price: 20, inStock: true },
  { name: "Desk", price: 300, inStock: false },
];

const result = products
  .filter((product) => product.inStock)
  .toSorted((a, b) => a.price - b.price)
  .map((product) => `${product.name}: $${product.price}`);

console.log(result);
```

Expected output:

```text
[ 'Mouse: $20', 'Laptop: $900' ]
```

Read it from top to bottom: keep what is in stock, sort by price, create the texts.

## How you will use this in React

```jsx
<ul>
  {products
    .filter((product) => product.name.toLowerCase().includes(search))
    .map((product) => (
      <li key={product.id}>{product.name}</li>
    ))}
</ul>
```

This is a complete search result list. `key` helps React recognize each element, and Module 4 explains it.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `map((p) => { p.name })` gives `[undefined, undefined]` | Remove the braces or add `return` |
| Using `map` only to do something, ignoring the result | Use `for...of` or `forEach` |
| `filter(...)[0]` to get one element | Use `find` |
| `sort()` on React state | Use `toSorted()` |

## Exercises

Use this list:

```js
const users = [
  { id: 1, name: "Anna", age: 31, active: true },
  { id: 2, name: "Ben", age: 17, active: true },
  { id: 3, name: "Carla", age: 45, active: false },
];
```

1. Create an array with the names of all active users.
2. Check whether every user is an adult.
3. Calculate the average age.
4. Remove the user with id 2.

## Solutions

```js
const users = [
  { id: 1, name: "Anna", age: 31, active: true },
  { id: 2, name: "Ben", age: 17, active: true },
  { id: 3, name: "Carla", age: 45, active: false },
];

const activeNames = users.filter((user) => user.active).map((user) => user.name);
const allAdults = users.every((user) => user.age >= 18);
const averageAge = users.reduce((sum, user) => sum + user.age, 0) / users.length;
const withoutBen = users.filter((user) => user.id !== 2);

console.log(activeNames);
console.log(allAdults);
console.log(averageAge);
console.log(withoutBen.length);
```

Expected output:

```text
[ 'Anna', 'Ben' ]
false
31
2
```

In the first answer, `filter` must come before `map`. After `map`, only the names remain, and `active` is gone. For an empty list, the average would be `0 / 0`, which is `NaN`, so a real app checks for that.

## Chapter 3 review

**Key takeaways**

- JSX needs expressions, so React uses the ternary, `&&` and `map` instead of `if` and `for`.
- `map` changes, `filter` selects, `find` gets one, and `reduce` combines.
- These methods return new values and don't change the original array.

**Terminology**

| Term | Meaning |
| --- | --- |
| Expression | Code that produces a value |
| Statement | Code that does something, such as `if` or `for` |
| Truthy / falsy | Counts as true / counts as false |
| Ternary | `condition ? a : b` |

**Knowledge assessment**

1. Why can't you write `if` inside JSX braces?
2. What does `0 && "text"` return, and why is this a problem in React?
3. Which method removes an item from a list without changing the original?
4. What does `find` return when nothing matches?

::: details Show the answers
1. `if` is a statement. Braces in JSX need an expression.
2. It returns `0`, and React shows it on the page.
3. `filter`.
4. `undefined`.
:::
