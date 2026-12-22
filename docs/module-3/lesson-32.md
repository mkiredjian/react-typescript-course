# Lesson 32: Handling null and undefined

Module 3, Chapter 1. The goal is to handle missing values so that they never crash your app. This lesson also reviews Chapter 1.

## Why this matters

`Cannot read properties of undefined` is one of the most common errors in JavaScript apps. With `strict` switched on, TypeScript prevents almost all of them, because a missing value becomes part of the type.

## `null` or `undefined`?

| | Meaning | Typical source |
| --- | --- | --- |
| `undefined` | "Nothing was given" | A missing property, `find` without a match, an optional prop |
| `null` | "Empty on purpose" | A database field, an API, "no user selected" in state |

TypeScript treats them as two different types.

## A value that may be missing

```ts
type User = { name: string };

let currentUser: User | null = null;

currentUser = { name: "Anna" };

console.log(currentUser.name);
```

Expected output:

```text
Anna
```

`User | null` is a **union**: the value is a `User` or `null`. The next lesson is about unions.

TypeScript follows your code. After the assignment, it knows that `currentUser` is a user. In a function it can't know that, so you must check:

```ts
type User = { name: string };

function greet(user: User | null) {
  return `Hello, ${user.name}`;
}
```

TypeScript reports:

```text
error TS18047: 'user' is possibly 'null'.
```

## Four ways to handle it

### 1. Check with `if`

```ts
type User = { name: string };

function greet(user: User | null): string {
  if (user === null) {
    return "Hello, guest";
  }
  return `Hello, ${user.name}`;
}

console.log(greet(null));
console.log(greet({ name: "Anna" }));
```

Expected output:

```text
Hello, guest
Hello, Anna
```

After the `if`, TypeScript knows that `user` can't be `null` any more. This is called **narrowing**, and Lesson 36 covers it in detail.

### 2. Optional chaining and a default value

```ts
type User = { name: string; address?: { city: string } };

const user: User = { name: "Anna" };

console.log(user.address?.city ?? "No city");
```

Expected output:

```text
No city
```

This is the best choice for showing a value.

### 3. Stop with an error

```ts
function getRequired(value: string | undefined, label: string): string {
  if (value === undefined) {
    throw new Error(`${label} is missing`);
  }
  return value;
}

console.log(getRequired("https://api.example.com", "API address"));
```

Expected output:

```text
https://api.example.com
```

Use this when the program can't work without the value. A clear message is better than a strange error later.

### 4. The `!` operator, and why to avoid it

```ts
const names = ["Anna", "Ben"];
const result = names.find((name) => name === "Zara")!;

console.log(typeof result);
```

Expected output:

```text
undefined
```

`!` tells TypeScript: "Trust me, this exists." It **checks nothing**. Here the promise was wrong, and `result.length` would crash.

You saw one acceptable use in `main.tsx`: `document.getElementById('root')!`. The element is written in `index.html`, so we know it exists.

## `if (value)` can be too strict

```ts
function showRating(rating: number | undefined): string {
  if (!rating) return "Not rated";
  return `Rating: ${rating}`;
}

console.log(showRating(0));
```

Expected output:

```text
Not rated
```

A rating of 0 is a real rating, but `!rating` treats it as missing. Write exactly what you mean: `rating === undefined`.

## Optional or `| undefined`?

```ts
type A = { phone?: string };
type B = { phone: string | undefined };

const a: A = {};
const b: B = { phone: undefined };

console.log(a.phone === b.phone);
```

Expected output:

```text
true
```

- In `A`, you may leave the property out.
- In `B`, you must write it, even if the value is `undefined`. Use this when nobody should forget to think about it.

## How you will use this in React

```tsx
const [user, setUser] = useState<User | null>(null);

if (user === null) return <p>Loading...</p>;

return <h1>{user.name}</h1>;
```

Before the data arrives, there is no user, and the type says so. TypeScript won't let you show `user.name` until you have handled the loading state.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| Adding `!` until the errors disappear | Handle the missing case |
| `useState<User>({} as User)` as an empty start | This is a lie to TypeScript. Use `User \| null`. |
| `if (!count)` when 0 is valid | `if (count === undefined)` |

## Exercises

**Exercise 1 (coding).** Write `getInitial(name: string | null)`. It returns the first letter in capitals, or `?`.

**Exercise 2.** What is the problem here, and how do you fix it?

```ts
const users = [{ id: 1, name: "Anna" }];
const user = users.find((u) => u.id === 5)!;
console.log(user.name);
```

**Exercise 3 (coding).** A product has an optional `discount`. Write `getPrice`, which subtracts it if it exists.

## Solutions

**Exercise 1**

```ts
function getInitial(name: string | null): string {
  return name?.[0]?.toUpperCase() ?? "?";
}

console.log(getInitial("anna"), getInitial(null), getInitial(""));
```

Expected output:

```text
A ? ?
```

An empty text has no first letter, so the second `?.` is needed.

**Exercise 2.** No user has id 5, so `user` is `undefined` and the program crashes. The `!` hid the warning. Remove it and handle the missing user.

**Exercise 3**

```ts
type Product = { price: number; discount?: number };

function getPrice({ price, discount = 0 }: Product): number {
  return price - discount;
}

console.log(getPrice({ price: 100 }), getPrice({ price: 100, discount: 15 }));
```

Expected output:

```text
100 85
```

## Chapter 1 review

**Key takeaways**

- Let TypeScript infer simple values. Write types for parameters and data.
- `string[]` is a list, and `[string, number]` is a tuple.
- Use a type alias to describe the shape of an object.
- `?` marks a property that may be missing, and `| null` marks a value that may be empty.

**Terminology**

| Term | Meaning |
| --- | --- |
| Annotation | A type that you write yourself |
| Inference | A type that TypeScript works out |
| Tuple | An array with fixed positions |
| Type alias | A name for a type |
| Optional property | A property that may be missing |
| Non-null assertion | The `!` operator, which removes a warning without a check |

**Knowledge assessment**

1. When must you write a type for a parameter?
2. What is the type of `useState([])` missing?
3. What is the difference between `phone?: string` and `phone: string | undefined`?
4. What does `!` check while the program runs?

::: details Show the answers
1. Almost always. TypeScript can't guess it, except for callbacks such as in `map`.
2. The type of the elements. Write `useState<Product[]>([])`.
3. The first can be left out. The second must be written, even if it is `undefined`.
4. Nothing.
:::
