# Lesson 39: Generic functions

Module 3, Chapter 3. The goal is to write one function that works with many types and still keeps full type checking.

## The problem

We want a function that returns the first element of any list.

**Attempt 1: one type.** It works only for text:

```ts
function getFirst(items: string[]): string | undefined {
  return items[0];
}

console.log(getFirst(["a", "b"]));
```

**Attempt 2: `any`.** It works for everything, but the type is lost:

```ts
function getFirst(items: any[]): any {
  return items[0];
}

const first = getFirst([10, 20]);
console.log(first.toUpperCase);
```

Expected output:

```text
undefined
```

TypeScript doesn't warn us that a number has no `toUpperCase`.

## The solution: a type parameter

```ts
function getFirst<T>(items: T[]): T | undefined {
  return items[0];
}

const firstName = getFirst(["Anna", "Ben"]);
const firstPrice = getFirst([20, 900]);

console.log(firstName?.toUpperCase());
console.log(firstPrice?.toFixed(2));
```

Expected output:

```text
ANNA
20.00
```

**Read it like this:** "`getFirst` works with some type, and I call it `T`. It receives a list of `T` and returns a `T` or `undefined`."

- A normal parameter is a placeholder for a **value**.
- A **type parameter** is a placeholder for a **type**.

`T` is only a name, short for "type". When you call the function, TypeScript looks at the argument and fills in the type:

| Call | `T` is | Result |
| --- | --- | --- |
| `getFirst(["Anna"])` | `string` | `string \| undefined` |
| `getFirst([20])` | `number` | `number \| undefined` |

**Java developers:** it is the same idea as `<T> T getFirst(List<T> items)`.

### Watch: from `any` to a generic

<video controls preload="metadata" playsinline width="100%" poster="/videos/lesson-39-demo-1.jpg" src="/videos/lesson-39-demo-1.mp4"></video>

*No sound. The explanations are written on the screen.*

## Writing the type yourself

Usually TypeScript infers it. Sometimes there is nothing to infer from:

```ts
function createList<T>(): T[] {
  return [];
}

const names = createList<string>();
names.push("Anna");

console.log(names);
```

Expected output:

```text
[ 'Anna' ]
```

This is exactly the situation in `useState<User | null>(null)`. From `null` alone, TypeScript can't know that a user will come later.

## Several type parameters

```ts
function makePair<A, B>(first: A, second: B): [A, B] {
  return [first, second];
}

const pair = makePair("Laptop", 900);

console.log(pair[0].length, pair[1] + 1);
```

Expected output:

```text
6 901
```

## Constraints: not every type

```ts
function getLonger<T>(a: T, b: T): T {
  return a.length > b.length ? a : b;
}
```

TypeScript reports:

```text
error TS2339: Property 'length' does not exist on type 'T'.
error TS2339: Property 'length' does not exist on type 'T'.
```

The same error appears twice, once for `a` and once for `b`. `T` could be a number, and numbers have no length. With `extends`, you say what `T` must have:

```ts
function getLonger<T extends { length: number }>(a: T, b: T): T {
  return a.length > b.length ? a : b;
}

console.log(getLonger("cat", "horse"));
console.log(getLonger([1, 2, 3], [4]));
```

Expected output:

```text
horse
[ 1, 2, 3 ]
```

`T extends { length: number }` means: "any type, as long as it has a `length` that is a number." This is called a **constraint**.

A very practical example finds something by its id, for any kind of object:

```ts
function findById<T extends { id: number }>(items: T[], id: number): T | undefined {
  return items.find((item) => item.id === id);
}

const users = [{ id: 1, name: "Anna" }];
const products = [{ id: 7, price: 20 }];

console.log(findById(users, 1)?.name);
console.log(findById(products, 7)?.price);
```

Expected output:

```text
Anna
20
```

The result keeps its full type. TypeScript knows that a user has a `name` and a product has a `price`.

## When not to use a generic

```ts
function printLength<T extends string>(text: T): void {
  console.log(text.length);
}

printLength("abc");
```

`T` appears only once, so it connects nothing. `text: string` is simpler and does the same.

**The rule:** a type parameter should appear at least twice, for example in a parameter and in the result.

## How you will use this in React

```tsx
const [users, setUsers] = useState<User[]>([]);
const inputRef = useRef<HTMLInputElement>(null);
```

You use generics from the first day, because React's hooks are generic functions. Writing your own comes later, for reusable components and hooks.

**A small trap in `.tsx` files:** the arrow function `<T>(x: T) => x` can be confused with a JSX tag. Write `<T,>(x: T) => x`, or use a normal `function`.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| Making everything generic | Start with a concrete type. Change it when a second type really appears. |
| `<T>` without a constraint, then using `.id` | Add `T extends { id: number }` |
| `getFirst<string>([1, 2])` | Don't write the type if TypeScript can infer it |

## Exercises

**Exercise 1 (coding).** Write `getLast`, which returns the last element of any list.

**Exercise 2 (coding).** Write `groupCount<T>(items: T[], getKey: (item: T) => string)`. It returns how many items belong to each key.

**Exercise 3.** Is this generic useful?

```ts
function log<T>(value: T): void {
  console.log(value);
}
```

## Solutions

**Exercise 1**

```ts
function getLast<T>(items: T[]): T | undefined {
  return items.at(-1);
}

console.log(getLast([1, 2, 3]), getLast([]));
```

Expected output:

```text
3 undefined
```

**Exercise 2**

```ts
function groupCount<T>(items: T[], getKey: (item: T) => string): Record<string, number> {
  const result: Record<string, number> = {};
  for (const item of items) {
    const key = getKey(item);
    result[key] = (result[key] ?? 0) + 1;
  }
  return result;
}

const users = [
  { name: "Anna", city: "Yerevan" },
  { name: "Ben", city: "Beirut" },
  { name: "Carla", city: "Yerevan" },
];

console.log(groupCount(users, (user) => user.city));
```

Expected output:

```text
{ Yerevan: 2, Beirut: 1 }
```

Here `T` connects the list with the function: `getKey` receives exactly the type that the list contains.

**Exercise 3.** No. `T` appears only once. `value: unknown` says the same thing more simply.
