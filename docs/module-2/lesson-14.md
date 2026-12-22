# Lesson 14: Arrays and objects

Module 2, Chapter 1. The goal is to group values together. Almost all data in a React app has one of these two shapes. This lesson also reviews Chapter 1.

## Objects: one thing with named parts

```js
const product = {
  id: 1,
  name: "Laptop",
  price: 900,
  inStock: true,
};

console.log(product.name);
console.log(product["price"]);
console.log(product.color);
```

Expected output:

```text
Laptop
900
undefined
```

- `name: "Laptop"` is a **property**. `name` is the **key** and `"Laptop"` is the value.
- `product.name` reads a property. This is the usual way.
- `product["price"]` does the same. Use it when the key is stored in a variable.
- `color` doesn't exist, so the result is `undefined`. There is no error.

An object doesn't need a class, unlike in Java. You write it directly.

### A key from a variable

```js
const settings = { theme: "dark", language: "en" };
const key = "theme";

console.log(settings[key]);
console.log(settings.key);
```

Expected output:

```text
dark
undefined
```

`settings.key` looks for a property that is really called `key`.

### Short way to write properties

```js
const name = "Mouse";
const price = 20;

const product = { name, price };

console.log(product);
```

Expected output:

```text
{ name: 'Mouse', price: 20 }
```

When the variable and the key have the same name, you write it once.

### Going through an object

```js
const stock = { laptops: 5, mice: 12 };

console.log(Object.keys(stock));
console.log(Object.values(stock));
console.log(Object.entries(stock));
```

Expected output:

```text
[ 'laptops', 'mice' ]
[ 5, 12 ]
[ [ 'laptops', 5 ], [ 'mice', 12 ] ]
```

## Arrays: an ordered list

```js
const colors = ["red", "green", "blue"];

console.log(colors[0]);
console.log(colors.length);
console.log(colors.at(-1));
console.log(colors[10]);
```

Expected output:

```text
red
3
blue
undefined
```

- Positions start at **0**. A position is called an **index**.
- `at(-1)` reads the last element.
- An index that doesn't exist gives `undefined`, not an exception as in Java.

### Methods that change the array

```js
const queue = ["Anna"];

queue.push("Ben");
queue.unshift("Zara");
console.log(queue);

queue.pop();
queue.shift();
console.log(queue);
```

Expected output:

```text
[ 'Zara', 'Anna', 'Ben' ]
[ 'Anna' ]
```

| | At the end | At the start |
| --- | --- | --- |
| Add | `push` | `unshift` |
| Remove | `pop` | `shift` |

**Remember this group.** These methods change the original array, so we don't use them on React state. Lesson 22 shows the safe way.

### Helpful methods that don't change it

```js
const tags = ["js", "react", "css"];

console.log(tags.includes("react"));
console.log(tags.indexOf("css"));
console.log(tags.join(", "));
console.log(tags.slice(0, 2));
```

Expected output:

```text
true
2
js, react, css
[ 'js', 'react' ]
```

`slice(0, 2)` copies from index 0 up to, but not including, index 2.

## The most common shape: an array of objects

```js
const users = [
  { id: 1, name: "Anna", address: { city: "Yerevan" } },
  { id: 2, name: "Ben", address: { city: "Beirut" } },
];

console.log(users[1].name);
console.log(users[0].address.city);
console.log(users.length);
```

Expected output:

```text
Ben
Yerevan
2
```

Read `users[0].address.city` from left to right: the list, its first user, that user's address, and the city.

Most REST APIs send data in this shape.

## How you will use this in React

- **Props** arrive as an object.
- A **list on the screen** comes from an array of objects.
- **State** is often an object (a form) or an array (a shopping cart).

## Common mistakes

| Mistake | Fix |
| --- | --- |
| Reading the first element with `list[1]` | Indexes start at 0 |
| Checking for an empty array with `if (list)` | An empty array counts as true. Use `list.length === 0`. |
| `typeof list` to detect an array | It returns `"object"`. Use `Array.isArray(list)`. |

## Exercises

**Exercise 1 (coding).** Create an object for a book with a title, a price and a list of two authors. Print the second author.

**Exercise 2.** What does this print?

```js
const data = { items: [{ price: 5 }, { price: 8 }] };
console.log(data.items[1].price);
console.log(data.items.length);
console.log(data.total);
```

**Exercise 3 (coding).** Write code that prints the last element of an array of any length, without using `at`.

## Solutions

**Exercise 1**

```js
const book = {
  title: "Learning React",
  price: 40,
  authors: ["Anna", "Ben"],
};

console.log(book.authors[1]);
```

Expected output:

```text
Ben
```

**Exercise 2.** It prints `8`, `2` and `undefined`.

**Exercise 3**

```js
const list = ["a", "b", "c"];

console.log(list[list.length - 1]);
```

Expected output:

```text
c
```

The length is 3, but the last index is 2.

## Chapter 1 review

**Key takeaways**

- Use `const` by default and `let` when a value must change.
- Primitives are copied by value. Objects and arrays are shared by address.
- `===` on objects compares addresses, not content.
- Text inside backticks can contain `${values}`.

**Terminology**

| Term | Meaning |
| --- | --- |
| Primitive | A simple value, such as text or a number |
| Reference | The address of an object or array |
| Template literal | Text in backticks |
| Property / key | A named part of an object |
| Index | A position in an array, starting at 0 |

**Knowledge assessment**

1. Can you change `user.name` if `user` is a `const`?
2. What is the result of `[] === []`?
3. What is the result of `"2" + 2`?
4. Which method adds to the end of an array, and does it change the original?

::: details Show the answers
1. Yes. `const` protects only the name `user`.
2. `false`. They are two different arrays.
3. `"22"`, because one value is text.
4. `push`, and yes, it changes the original.
:::
