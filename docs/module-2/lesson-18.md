# Lesson 18: Loops

Module 2, Chapter 3. The goal is to repeat work, and to know when React code uses a loop and when it doesn't.

## Why loops?

A loop runs the same code several times, for example once for each product in a cart.

## `for...of`: the easiest loop for lists

```js
const names = ["Anna", "Ben", "Carla"];

for (const name of names) {
  console.log(`Hello, ${name}`);
}
```

Expected output:

```text
Hello, Anna
Hello, Ben
Hello, Carla
```

Read it as "for each name of names". It is the same idea as `for (String name : names)` in Java. `const` works because each round gets a new variable.

If you also need the position:

```js
const names = ["Anna", "Ben"];

for (const [index, name] of names.entries()) {
  console.log(index, name);
}
```

Expected output:

```text
0 Anna
1 Ben
```

## The classic `for` loop

```js
for (let i = 1; i <= 3; i++) {
  console.log(i);
}
```

Expected output:

```text
1
2
3
```

| Part | Meaning |
| --- | --- |
| `let i = 1` | Start here |
| `i <= 3` | Continue while this is true |
| `i++` | After each round, add 1 |

Use it when you need numbers rather than the elements of a list.

## `while`: repeat until something changes

```js
let balance = 100;
let months = 0;

while (balance > 0) {
  balance = balance - 30;
  months++;
}

console.log(months);
```

Expected output:

```text
4
```

Use `while` when you don't know the number of rounds in advance. **Be careful:** if the condition never becomes false, the loop never ends and the browser tab freezes.

## `break` and `continue`

```js
const prices = [10, -1, 30, 999, 20];

for (const price of prices) {
  if (price < 0) continue;
  if (price > 500) break;
  console.log(price);
}
```

Expected output:

```text
10
30
```

- `continue` skips to the next round, so `-1` isn't printed.
- `break` ends the whole loop, so `20` is never reached.

## Which loop should you choose?

| Situation | Choose |
| --- | --- |
| Do something with each element | `for...of` |
| Count numbers | `for` |
| Unknown number of rounds | `while` |
| Create a new list from a list | `map` or `filter` (Lesson 19) |

**Avoid `for...in` for arrays.** It goes through the *keys* and gives them to you as text (`"0"`, `"1"`), not the values.

## How you will use this in React

A loop is a statement, so you can't put it inside JSX braces. To show a list, React developers use `map`:

```jsx
<ul>
  {names.map((name) => (
    <li key={name}>{name}</li>
  ))}
</ul>
```

You still use loops in helper functions, outside the JSX.

**Hooks and loops:** never call a hook such as `useState` inside a loop. React relies on hooks running in the same order in every render. Module 5 explains why.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `i <= list.length` | The last index is `length - 1`, so use `<` |
| Changing an array while looping over it | Build a new array instead |
| A `while` loop that never changes its condition | Make sure every round moves towards the end |

## Exercises

**Exercise 1 (coding).** Calculate the sum of `[5, 10, 20]` with `for...of`.

**Exercise 2 (coding).** Print only the names that start with `A` from `["Anna", "Ben", "Alex"]`.

**Exercise 3.** How many times does this print?

```js
for (let i = 0; i < 10; i += 3) {
  console.log(i);
}
```

## Solutions

**Exercise 1**

```js
const numbers = [5, 10, 20];
let sum = 0;

for (const number of numbers) {
  sum += number;
}

console.log(sum);
```

Expected output:

```text
35
```

`sum` is created **before** the loop. If you create it inside, it starts again at 0 in every round.

**Exercise 2**

```js
for (const name of ["Anna", "Ben", "Alex"]) {
  if (name.startsWith("A")) {
    console.log(name);
  }
}
```

Expected output:

```text
Anna
Alex
```

**Exercise 3.** Four times: 0, 3, 6 and 9. The next value is 12, which is not less than 10.
