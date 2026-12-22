# Lesson 23: Optional chaining and nullish coalescing

Module 2, Chapter 4. The goal is to handle missing data safely with `?.` and `??`. This lesson also reviews Chapter 4.

## The problem: missing data

Data from a server is often incomplete. Reading a property of something that doesn't exist stops the program:

```js
const user = { name: "Anna" };

console.log(user.address.city);
```

```text
TypeError: Cannot read properties of undefined (reading 'city')
```

`user.address` is `undefined`, and `undefined` has no properties. In React, an error like this can make the whole page blank.

## Optional chaining: `?.`

`?.` means: "continue only if the value on the left exists. Otherwise, the result is `undefined`."

```js
const user = { name: "Anna" };

console.log(user.address?.city);
console.log(user.address?.city?.toUpperCase());
```

Expected output:

```text
undefined
undefined
```

It checks for `null` and `undefined` only. It also works with array positions and functions:

```js
const order = { items: ["Mouse"] };

console.log(order.items?.[0]);
console.log(order.gifts?.[0]);
console.log(order.onPaid?.());
```

Expected output:

```text
Mouse
undefined
undefined
```

`order.onPaid?.()` calls the function only if it exists.

## Nullish coalescing: `??`

`??` gives a replacement when the left side is `null` or `undefined`:

```js
const user = { name: "Anna", phone: null };

console.log(user.phone ?? "No phone number");
console.log(user.name ?? "Unknown");
```

Expected output:

```text
No phone number
Anna
```

**Nullish** means "`null` or `undefined`".

## `??` or `||`?

Both can give a replacement value, but they react to different things:

```js
const quantity = 0;
const nickname = "";

console.log(quantity || 1);
console.log(quantity ?? 1);
console.log(nickname || "Guest");
console.log(nickname ?? "Guest");
```

The output is `1`, `0`, `Guest`, and an empty line.

| Operator | Uses the replacement for |
| --- | --- |
| `\|\|` | Every falsy value: `0`, `""`, `false`, `null`, `undefined`, `NaN` |
| `??` | Only `null` and `undefined` |

A quantity of 0 is a real value, and `||` wrongly replaced it with 1. **Use `??` for default values.** Use `||` only when you also want to replace empty text or zero.

## Using both together

```js
const users = [
  { name: "Anna", address: { city: "Yerevan" } },
  { name: "Ben" },
];

for (const user of users) {
  console.log(`${user.name}: ${user.address?.city ?? "unknown city"}`);
}
```

Expected output:

```text
Anna: Yerevan
Ben: unknown city
```

## Don't use `?.` everywhere

If a value must always exist, `?.` hides the real problem. The page shows nothing, and you don't know why.

- **Data that may be missing**, such as an optional phone number: use `?.`.
- **Data that must exist**: let the error appear, then find out why it is missing.

TypeScript helps here. It knows which properties are optional, so it tells you where `?.` is needed.

## How you will use this in React

```jsx
<p>{user?.address?.city ?? "No address yet"}</p>
<button onClick={() => onSelect?.(product.id)}>Select</button>
```

- While data is loading, `user` doesn't exist yet. `?.` prevents an error.
- `onSelect?.()` calls an optional prop only if the parent sent it.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `count \|\| 10` when 0 is valid | `count ?? 10` |
| `user?.address.city` | If `address` may be missing, write `user?.address?.city` |
| `a ?? b \|\| c` | JavaScript doesn't allow this mix. Add parentheses. |

## Exercises

**Exercise 1.** What is the result of each line?

```js
console.log(null ?? "A");
console.log(0 ?? "A");
console.log(0 || "A");
console.log(false ?? "A");
```

**Exercise 2 (coding).** Print the first tag of each article, or `no tags`:

```js
const articles = [{ tags: ["react"] }, { tags: [] }, {}];
```

**Exercise 3.** Improve this code:

```js
const city =
  user && user.address && user.address.city ? user.address.city : "Unknown";
```

## Solutions

**Exercise 1.** `A`, `0`, `A`, `false`.

**Exercise 2**

```js
const articles = [{ tags: ["react"] }, { tags: [] }, {}];

for (const article of articles) {
  console.log(article.tags?.[0] ?? "no tags");
}
```

Expected output:

```text
react
no tags
no tags
```

The second article has an empty array, so `[0]` is `undefined`. The third has no `tags` at all.

**Exercise 3**

```js
const user = { name: "Anna" };
const city = user?.address?.city ?? "Unknown";

console.log(city);
```

Expected output:

```text
Unknown
```

There is one small difference: the original also replaces an empty text, but `??` doesn't. If you want that, use `||` here.

## Chapter 4 review

**Key takeaways**

- Destructuring takes values out. Objects use names, and arrays use positions.
- Spread copies one level only.
- Never change React state. Create a new object or array.
- `?.` stops safely at missing data, and `??` gives a default.

**Terminology**

| Term | Meaning |
| --- | --- |
| Destructuring | Taking values out of an object or array |
| Spread / rest | Unpacking values / collecting values |
| Shallow copy | A copy of the first level only |
| Mutation | Changing the original data |
| Pure function | A function that changes nothing outside itself |
| Nullish | `null` or `undefined` |

**Knowledge assessment**

1. Why can you choose any names in `const [a, b] = useState(0)`?
2. What is wrong with `items.push(x); setItems(items);`?
3. What is the result of `{ ...{ a: 1 }, a: 2 }`?
4. When is `||` the wrong choice for a default value?

::: details Show the answers
1. `useState` returns an array, and arrays use positions, not names.
2. The array is still the same one, so React sees no change.
3. `{ a: 2 }`. The later value wins.
4. When `0`, `""` or `false` are valid values.
:::
