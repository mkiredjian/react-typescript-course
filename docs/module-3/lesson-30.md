# Lesson 30: Arrays and tuples

Module 3, Chapter 1. The goal is to describe lists, and to understand the type of `useState`.

## Typed arrays

```ts
const names: string[] = ["Anna", "Ben"];
const prices: number[] = [20, 900];

names.push("Carla");

console.log(names.length, prices[0]);
```

Expected output:

```text
3 20
```

`string[]` means "an array that contains only strings". `Array<string>` means exactly the same. Most people prefer the short form.

A wrong element is reported immediately:

```ts
const prices: number[] = [20, 900];
prices.push("free");
```

TypeScript reports:

```text
error TS2345: Argument of type 'string' is not assignable to parameter of type 'number'.
```

## Array methods know the type

```ts
const names = ["Anna", "Ben"];

const lengths = names.map((name) => name.length);
const longNames = names.filter((name) => name.length > 3);

console.log(lengths, longNames);
```

Expected output:

```text
[ 4, 3 ] [ 'Anna' ]
```

You didn't write a type for `name`. TypeScript knows that `names` contains strings, so `name` must be a string. This is called **contextual typing**. It also works out that `lengths` is a `number[]`.

## Empty arrays need a type

```ts
const cart: string[] = [];
cart.push("Mouse");

console.log(cart);
```

Expected output:

```text
[ 'Mouse' ]
```

Without `string[]`, TypeScript has nothing to look at. In React this matters a lot: `useState([])` gives a list that accepts nothing, so you write `useState<string[]>([])`.

## `find` may return nothing

```ts
const names = ["Anna", "Ben"];
const result = names.find((name) => name.startsWith("Z"));

console.log(result.length);
```

TypeScript reports:

```text
error TS18048: 'result' is possibly 'undefined'.
```

This is one of the best features of TypeScript. It knows that `find` can fail, and it makes you handle that case:

```ts
const names = ["Anna", "Ben"];
const result = names.find((name) => name.startsWith("Z"));

console.log(result?.length ?? "Not found");
```

Expected output:

```text
Not found
```

**A gap to know about:** `names[10]` has the type `string`, although the real value is `undefined`. By default, TypeScript doesn't check indexes. The setting `noUncheckedIndexedAccess` adds this check, and many professional projects switch it on.

## Read-only arrays

```ts
function getTotal(prices: readonly number[]) {
  prices.push(0);
  return prices.length;
}
```

TypeScript reports:

```text
error TS2339: Property 'push' does not exist on type 'readonly number[]'.
```

`readonly` promises that the function doesn't change the array. Methods that change it, such as `push` and `sort`, disappear. It is a good way to protect React state from mutation (Lesson 22).

## Tuples: a fixed number of positions

A **tuple** is an array with a fixed length, where each position has its own type:

```ts
const point: [number, number] = [10, 20];
const entry: [string, number] = ["Laptop", 900];

const [name, price] = entry;

console.log(name.toUpperCase(), price.toFixed(2));
```

Expected output:

```text
LAPTOP 900.00
```

TypeScript knows that the first element is text and the second is a number.

```ts
const entry: [string, number] = ["Laptop"];
```

TypeScript reports:

```text
error TS2322: Type '[string]' is not assignable to type '[string, number]'.
```

### Array or tuple?

| | Array | Tuple |
| --- | --- | --- |
| Length | Any | Fixed |
| Types | The same for all elements | One for each position |
| Example | A list of products | A value and its setter |

For more than two or three values, use an object. `user.age` is much clearer than `user[3]`.

## How you will use this in React

`useState` returns a tuple: the value, and the function that changes it.

```tsx
const [count, setCount] = useState(0);
// count: number
// setCount: a function that accepts a number
```

When you write your own hook that returns two values, add `as const`:

```ts
function useFakeToggle(start: boolean) {
  const toggle = () => !start;
  return [start, toggle] as const;
}

const [value, toggle] = useFakeToggle(true);
console.log(value, toggle());
```

Expected output:

```text
true false
```

Without `as const`, TypeScript infers a normal array in which **each** element could be the boolean or the function. Then `toggle()` would be an error.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `[string]` when you mean a list | `[string]` is a tuple with one element. Use `string[]`. |
| `useState([])` | `useState<Product[]>([])` |
| Ignoring the result of `find` when it is `undefined` | Use `?.`, `??` or an `if` |

## Exercises

**Exercise 1.** Write the type of each value: `[1, 2, 3]` as a list, `["Anna", 31]` as a fixed pair, and a list of such pairs.

**Exercise 2 (coding).** Write `getFirst(items: string[])`. It returns the first element, or `"empty"`.

**Exercise 3 (coding).** Write `getRange(numbers)`, which returns a tuple with the smallest and the largest number.

## Solutions

**Exercise 1.** `number[]`, `[string, number]` and `[string, number][]`.

**Exercise 2**

```ts
function getFirst(items: string[]): string {
  return items[0] ?? "empty";
}

console.log(getFirst(["a", "b"]), getFirst([]));
```

Expected output:

```text
a empty
```

**Exercise 3**

```ts
function getRange(numbers: number[]): [number, number] {
  return [Math.min(...numbers), Math.max(...numbers)];
}

const [min, max] = getRange([5, 2, 9]);
console.log(min, max);
```

Expected output:

```text
2 9
```

The return type makes it a tuple. Without it, TypeScript infers `number[]`, and the information about two positions is lost.
