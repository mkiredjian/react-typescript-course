# Lesson 38: Typing functions

Module 3, Chapter 3. The goal is to describe functions completely: parameters, results and callbacks.

## Parameters and return type

```ts
function getTotal(price: number, quantity: number): number {
  return price * quantity;
}

const getTax = (total: number): number => total * 0.2;

console.log(getTotal(20, 3), getTax(100));
```

Expected output:

```text
60 20
```

The type after the parentheses is the **return type**.

### Should you write the return type?

TypeScript can infer it, but writing it has a benefit. Compare what happens when you forget a case:

```ts
function getDiscount(level: "gold" | "silver"): number {
  if (level === "gold") {
    return 20;
  }
}
```

TypeScript reports:

```text
error TS2366: Function lacks ending return statement and return type does not include 'undefined'.
```

Without `: number`, TypeScript infers `20 | undefined`, and the error appears somewhere else, or nowhere.

**A practical rule:** write the return type for exported functions and for functions with several `return` lines. For short callbacks, let TypeScript infer it.

## Optional and default parameters

```ts
function greet(name: string, greeting?: string): string {
  return `${greeting ?? "Hello"}, ${name}`;
}

function repeat(text: string, times = 2): string {
  return text.repeat(times);
}

console.log(greet("Anna"), greet("Ben", "Hi"));
console.log(repeat("ab"), repeat("ab", 3));
```

Expected output:

```text
Hello, Anna Hi, Ben
abab ababab
```

- `greeting?` may be left out. Optional parameters must come last.
- `times = 2` needs no type, because TypeScript infers `number`. If you have a sensible default, prefer this form.

## Objects as parameters

With many parameters, calls become hard to read:

```ts
function createUser(name: string, age: number, isAdmin: boolean, isActive: boolean) {
  return { name, age, isAdmin, isActive };
}

console.log(createUser("Anna", 31, false, true).name);
```

What do `false` and `true` mean? An object explains itself:

```ts
type NewUser = {
  name: string;
  age: number;
  isAdmin?: boolean;
  isActive?: boolean;
};

function createUser({ name, age, isAdmin = false, isActive = true }: NewUser) {
  return { name, age, isAdmin, isActive };
}

console.log(createUser({ name: "Anna", age: 31, isAdmin: true }));
```

Expected output:

```text
{ name: 'Anna', age: 31, isAdmin: true, isActive: true }
```

**The difference:** the call shows the meaning of each value, and the order doesn't matter. React components work in exactly this way.

## Function types

A function is a value, so it has a type too:

```ts
type Calculation = (a: number, b: number) => number;

const add: Calculation = (a, b) => a + b;
const multiply: Calculation = (a, b) => a * b;

console.log(add(2, 3), multiply(2, 3));
```

Expected output:

```text
5 6
```

`(a: number, b: number) => number` describes a function that receives two numbers and returns one. The parameters in the lines below don't need types, because `Calculation` already describes them.

## Typing callbacks

```ts
function processItems(items: string[], onItem: (item: string, index: number) => void): void {
  items.forEach((item, index) => onItem(item, index));
}

processItems(["Mouse", "Desk"], (item, index) => {
  console.log(index + 1, item);
});
```

Expected output:

```text
1 Mouse
2 Desk
```

**You may use fewer parameters** than the type offers. `(item) => console.log(item)` is also correct here. The reverse is an error, because nobody would send the extra value.

An optional callback:

```ts
function save(text: string, onDone?: () => void): void {
  console.log(`Saved: ${text}`);
  onDone?.();
}

save("Draft");
save("Final", () => console.log("Finished"));
```

Expected output:

```text
Saved: Draft
Saved: Final
Finished
```

## Rest parameters

```ts
function sum(...numbers: number[]): number {
  return numbers.reduce((total, n) => total + n, 0);
}

console.log(sum(1, 2, 3));
```

Expected output:

```text
6
```

## How you will use this in React

```tsx
type TaskItemProps = {
  title: string;
  isDone: boolean;
  onToggle: () => void;
  onRename: (newTitle: string) => void;
};
```

A child component tells its parent what happened by calling a function from its props. The type describes exactly which information it sends. By convention, these props start with `on`.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `onSave: Function` | `Function` says nothing about parameters. Write `() => void`. |
| `(string) => void` in a type | This is a parameter **called** `string`. Write `(text: string) => void`. |
| An optional parameter before a required one | Put optional parameters last |

## Exercises

**Exercise 1 (coding).** Write a type `Validator` for functions that receive a text and return an error message or `null`. Then write `required` and `minLength(3)`-style validators.

**Exercise 2.** What is wrong?

```ts
function onChange(callback: (string) => void) {
  callback("text");
}
```

**Exercise 3 (coding).** Improve `sendEmail("a@b.com", "Hi", true, false, 3)` with an object parameter.

## Solutions

**Exercise 1**

```ts
type Validator = (value: string) => string | null;

const required: Validator = (value) =>
  value.trim() === "" ? "This field is required" : null;

const minLength =
  (length: number): Validator =>
  (value) =>
    value.length < length ? `At least ${length} characters` : null;

console.log(required(""));
console.log(minLength(3)("ab"));
console.log(minLength(3)("abc"));
```

Expected output:

```text
This field is required
At least 3 characters
null
```

`minLength` returns a function that remembers `length`: a closure, as in Lesson 16.

**Exercise 2.** `string` is only the name of the parameter here, so its type is missing. Write `(value: string) => void`.

**Exercise 3**

```ts
type EmailOptions = {
  to: string;
  subject: string;
  isUrgent?: boolean;
  sendCopy?: boolean;
  retries?: number;
};

function sendEmail({ to, subject, isUrgent = false, retries = 3 }: EmailOptions): string {
  return `${isUrgent ? "[URGENT] " : ""}${subject} -> ${to} (${retries} tries)`;
}

console.log(sendEmail({ to: "a@b.com", subject: "Hi", isUrgent: true }));
```

Expected output:

```text
[URGENT] Hi -> a@b.com (3 tries)
```
