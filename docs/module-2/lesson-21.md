# Lesson 21: Spread and rest operators

Module 2, Chapter 4. The goal is to copy, join and collect values with three dots: `...`

## One symbol, two jobs

| Name | What it does | Where you find it |
| --- | --- | --- |
| **Spread** | Unpacks values | On the right side of `=`, or when calling a function |
| **Rest** | Packs values together | On the left side of `=`, or in parameters |

Imagine a suitcase. Spread unpacks it, and rest puts everything that is left into it.

## Spread with arrays

```js
const fruits = ["apple", "banana"];

const copy = [...fruits];
const more = [...fruits, "cherry"];
const first = ["avocado", ...fruits];

console.log(more);
console.log(first);
console.log(copy === fruits);
```

Expected output:

```text
[ 'apple', 'banana', 'cherry' ]
[ 'avocado', 'apple', 'banana' ]
false
```

`[...fruits, "cherry"]` means: "create a new array, put all fruits in it, then add cherry." The original `fruits` doesn't change, and `copy` is a different array.

## Spread with objects

```js
const user = { name: "Anna", age: 31 };

const older = { ...user, age: 32 };

console.log(older);
console.log(user);
```

Expected output:

```text
{ name: 'Anna', age: 32 }
{ name: 'Anna', age: 31 }
```

**Step by step:** create a new object, copy all properties of `user`, then set `age` to 32.

**The order matters.** Later properties replace earlier ones:

```js
const user = { name: "Anna", age: 31 };

console.log({ ...user, age: 32 }.age);
console.log({ age: 32, ...user }.age);
```

Expected output:

```text
32
31
```

In the second line, the old `age` from `user` replaces 32.

## Spread when calling a function

```js
const scores = [70, 95, 88];

console.log(Math.max(...scores));
```

Expected output:

```text
95
```

`Math.max` expects separate numbers, not an array. Spread changes `Math.max([70, 95, 88])` into `Math.max(70, 95, 88)`.

## Rest: collect what is left

**In destructuring:**

```js
const user = { id: 1, name: "Anna", password: "secret" };

const { password, ...safeUser } = user;

console.log(safeUser);
```

Expected output:

```text
{ id: 1, name: 'Anna' }
```

`password` is taken out, and `safeUser` receives everything else. This is a neat way to create an object **without** a property.

**In parameters:**

```js
function sum(...numbers) {
  return numbers.reduce((total, number) => total + number, 0);
}

console.log(sum(1, 2));
console.log(sum(1, 2, 3, 4));
```

Expected output:

```text
3
10
```

`numbers` is a real array. This is similar to `int... numbers` in Java. The rest part must always come last.

## A copy is only one level deep

This is the most important warning in this lesson:

```js
const user = { name: "Anna", address: { city: "Yerevan" } };
const copy = { ...user };

copy.name = "Ben";
copy.address.city = "Beirut";

console.log(user.name);
console.log(user.address.city);
```

Expected output:

```text
Anna
Beirut
```

`name` was safely copied, but the city changed in **both** objects. Spread copied the *address* of the `address` object, not its content. This is called a **shallow copy**:

```text
user ───► { name: "Anna", address: ──┐ }
                                     ├──► { city: "Beirut" }
copy ───► { name: "Ben",  address: ──┘ }
```

Lesson 22 shows the solution.

## How you will use this in React

```jsx
setItems([...items, newItem]);
setUser({ ...user, name: "Ben" });

function Button({ children, ...props }) {
  return <button {...props}>{children}</button>;
}
```

- The first two lines create new state from the old state.
- `Button` takes out `children` and passes every other prop to the real button. Reusable components do this very often.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `{ age: 32, ...user }` | Put the new values **after** the spread |
| `[items, newItem]` | Without the dots you get an array inside an array |
| Thinking that spread copies everything deeply | Copy each level that you change |

## Exercises

**Exercise 1 (coding).** Join `[1, 2]` and `[3, 4]` into one array, with a `0` at the start.

**Exercise 2 (coding).** Create `updated` from `{ title: "Book", price: 30, stock: 4 }` with a price of 25. Don't change the original.

**Exercise 3 (coding).** Create a copy of `{ id: 5, name: "Mouse", internalCode: "X9" }` without `internalCode`.

## Solutions

**Exercise 1**

```js
const a = [1, 2];
const b = [3, 4];

console.log([0, ...a, ...b]);
```

Expected output:

```text
[ 0, 1, 2, 3, 4 ]
```

**Exercise 2**

```js
const book = { title: "Book", price: 30, stock: 4 };
const updated = { ...book, price: 25 };

console.log(updated.price, book.price);
```

Expected output:

```text
25 30
```

**Exercise 3**

```js
const product = { id: 5, name: "Mouse", internalCode: "X9" };
const { internalCode, ...publicProduct } = product;

console.log(publicProduct);
```

Expected output:

```text
{ id: 5, name: 'Mouse' }
```
