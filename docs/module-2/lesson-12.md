# Lesson 12: Primitive and reference types

Module 2, Chapter 1. The goal is to understand how JavaScript stores and compares values. **This is one of the most important lessons for React.**

## Two groups of values

| | Primitive types | Reference types |
| --- | --- | --- |
| Examples | text, numbers, `true`/`false` | objects, arrays, functions |
| The variable contains | The value itself | A reference: the "address" of the value |
| `===` compares | The values | The addresses |
| Can the value be changed? | No, only replaced | Yes |

## The primitive types

```js
console.log(typeof "Anna");
console.log(typeof 42);
console.log(typeof 3.14);
console.log(typeof true);
console.log(typeof undefined);
```

Expected output:

```text
string
number
number
boolean
undefined
```

- **string:** text.
- **number:** whole and decimal numbers. Unlike Java, there is no separate `int` and `double`.
- **boolean:** `true` or `false`.
- **undefined:** no value has been given yet.
- **null:** "empty on purpose". You choose it yourself.

There are two more, `bigint` for very large whole numbers and `symbol` for unique keys. You will rarely need them in React.

**A historic mistake:** `typeof null` gives `"object"`. It is a bug from the first version of JavaScript, and it can't be fixed without breaking old websites. Check with `value === null` instead.

## Copying a primitive

```js
let a = 10;
let b = a;

b = 20;

console.log(a, b);
```

Expected output:

```text
10 20
```

`b` received its own copy of the value.

## "Copying" an object

```js
const first = { price: 10 };
const second = first;

second.price = 20;

console.log(first.price);
```

Expected output:

```text
20
```

We changed `second`, but `first` changed too. There is **only one object**, with two names:

```text
first  ──┐
         ├──► { price: 20 }
second ──┘
```

Think of a house with two copies of its address. If somebody paints the house, both addresses lead to the painted house.

## Comparing

```js
console.log("Anna" === "Anna");
console.log({ name: "Anna" } === { name: "Anna" });

const user = { name: "Anna" };
const sameUser = user;
console.log(user === sameUser);
```

Expected output:

```text
true
false
true
```

- Line 1 compares two texts with the same value.
- Line 2 compares two **different objects** that only look the same.
- The last line compares one object with itself.

**Java developers:** `===` on objects works like `==` in Java. For text it is easier than in Java, because JavaScript compares the content of strings.

### Always use `===`

`==` converts the types before it compares, and this can hide bugs:

```js
console.log(5 == "5");
console.log(5 === "5");
```

Expected output:

```text
true
false
```

Use `===` (equal) and `!==` (not equal).

## How you will use this in React

React uses this kind of comparison to answer one question: **"Is the new state different from the old state?"**

If you change an object and give React the same object, the address is the same. React thinks that nothing changed, and **the screen doesn't update**. That is why we always create a new object. Lesson 22 shows how.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| Thinking `const b = a` copies an object | It copies only the address |
| Comparing objects or arrays with `===` to check their content | Compare the properties that matter, such as `a.id === b.id` |
| Using `==` | Use `===` |

## Exercises

**Exercise 1.** What does this print?

```js
const x = [1, 2];
const y = x;
y.push(3);
console.log(x.length);
console.log(x === y);
console.log([1, 2] === [1, 2]);
```

**Exercise 2.** A function receives an object and changes one of its properties. Does the caller see the change? Test it.

**Exercise 3.** Why does the screen not update if a React developer changes `user.name` and calls `setUser(user)`?

## Solutions

**Exercise 1.** It prints `3`, `true`, `false`. `push` adds an element, and `x` and `y` are the same array. The last line compares two different arrays.

**Exercise 2.** Yes, because the function receives the address:

```js
function makeFree(product) {
  product.price = 0;
}

const book = { price: 30 };
makeFree(book);

console.log(book.price);
```

Expected output:

```text
0
```

Hidden changes like this are hard to find. Good functions return a new object instead.

**Exercise 3.** `user` is still the same object with the same address, so React sees no difference.
