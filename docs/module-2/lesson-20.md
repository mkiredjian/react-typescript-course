# Lesson 20: Destructuring

Module 2, Chapter 4. The goal is to take values out of objects and arrays quickly. You will see this syntax in almost every React component.

## The problem

```js
const user = { name: "Anna", age: 31, city: "Yerevan" };

const name = user.name;
const age = user.age;

console.log(name, age);
```

This works, but it repeats every name. **Destructuring** does the same in one line.

## Destructuring an object

```js
const user = { name: "Anna", age: 31, city: "Yerevan" };

const { name, age } = user;

console.log(name, age);
```

Expected output:

```text
Anna 31
```

`{ name, age }` on the **left** side means: "take the properties `name` and `age`, and create variables with the same names." The object itself doesn't change.

With objects, the **name** matters and the order doesn't.

### Default values and new names

```js
const settings = { theme: "dark" };

const { theme: colorTheme, language = "en" } = settings;

console.log(colorTheme, language);
```

Expected output:

```text
dark en
```

- `theme: colorTheme` takes `theme` and calls the variable `colorTheme`.
- `language = "en"` uses `"en"` if the property is missing or `undefined`.

## Destructuring an array

```js
const colors = ["red", "green", "blue"];

const [first, second] = colors;
const [, , third] = colors;

console.log(first, second, third);
```

Expected output:

```text
red green blue
```

With arrays, the **position** matters, so you choose the names yourself. An empty place skips an element.

| | Object | Array |
| --- | --- | --- |
| Brackets | `{ }` | `[ ]` |
| What matters | The name | The position |
| Choosing your own name | `{ old: new }` | Any name works |

## Destructuring in parameters

**Original:**

```js
function describe(product) {
  return `${product.name} costs $${product.price}`;
}
```

**Improved:**

```js
function describe({ name, price }) {
  return `${name} costs $${price}`;
}

console.log(describe({ name: "Mouse", price: 20, stock: 5 }));
```

Expected output:

```text
Mouse costs $20
```

**The difference:** the first line now shows which properties the function needs. This is exactly how React components receive props.

## Nested data

```js
const order = {
  id: 7,
  customer: { name: "Anna", address: { city: "Yerevan" } },
};

const {
  customer: { name, address },
} = order;

console.log(name, address.city);
```

Expected output:

```text
Anna Yerevan
```

One level is usually enough. Deeper destructuring is hard to read, and it fails if a middle part is missing.

## How you will use this in React

```jsx
function ProductCard({ name, price, currency = "$" }) {
  const [quantity, setQuantity] = useState(1);
  // ...
}
```

- **Props** use object destructuring, often with default values.
- **`useState`** returns an array with two elements, so you use array destructuring. That is why you can choose the names `quantity` and `setQuantity` yourself.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `const { count, setCount } = useState(0)` | `useState` returns an array. Use `[count, setCount]`. |
| `function Card(name, price)` | A component receives **one** object. Use `function Card({ name, price })`. |
| Destructuring `undefined` or `null` | It throws a `TypeError`. Check first that the value exists. |

## Exercises

**Exercise 1 (coding).** Take `title` and `pages` from `{ title: "React", pages: 300, year: 2026 }` and print them.

**Exercise 2 (coding).** Swap two variables in one line with array destructuring.

**Exercise 3 (coding).** Write `greet`, which receives an object with `name` and an optional `greeting`. The default greeting is `Hello`.

## Solutions

**Exercise 1**

```js
const { title, pages } = { title: "React", pages: 300, year: 2026 };

console.log(title, pages);
```

Expected output:

```text
React 300
```

**Exercise 2**

```js
let a = 1;
let b = 2;

[a, b] = [b, a];

console.log(a, b);
```

Expected output:

```text
2 1
```

The right side creates a new array `[2, 1]`, and the left side takes it apart.

**Exercise 3**

```js
function greet({ name, greeting = "Hello" }) {
  return `${greeting}, ${name}!`;
}

console.log(greet({ name: "Anna" }));
console.log(greet({ name: "Ben", greeting: "Hi" }));
```

Expected output:

```text
Hello, Anna!
Hi, Ben!
```
