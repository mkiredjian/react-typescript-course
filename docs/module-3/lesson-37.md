# Lesson 37: Discriminated unions

Module 3, Chapter 2. The goal is to describe data that can be in different states, without allowing impossible combinations. **This is one of the most useful TypeScript patterns in React.** The lesson also reviews Chapter 2.

## The problem

Many programmers describe a request like this:

```ts
type RequestState = {
  isLoading: boolean;
  data?: string[];
  error?: string;
};

const strange: RequestState = {
  isLoading: true,
  data: ["Anna"],
  error: "Failed",
};

console.log(Object.keys(strange).length);
```

Expected output:

```text
3
```

TypeScript accepts it, but what does it mean? It is loading, it has finished **and** it has failed. This state makes no sense, and yet our type allows it.

## The solution

Describe each possible state separately, and give all of them one shared property:

```ts
type RequestState =
  | { status: "loading" }
  | { status: "success"; data: string[] }
  | { status: "error"; message: string };

function show(state: RequestState): string {
  switch (state.status) {
    case "loading":
      return "Loading...";
    case "success":
      return `Found ${state.data.length} users`;
    case "error":
      return `Error: ${state.message}`;
  }
}

console.log(show({ status: "loading" }));
console.log(show({ status: "success", data: ["Anna", "Ben"] }));
console.log(show({ status: "error", message: "No connection" }));
```

Expected output:

```text
Loading...
Found 2 users
Error: No connection
```

This is a **discriminated union**:

- **Union:** the state is one of three objects.
- **Discriminant:** the shared property, here `status`, that tells them apart. It has a different literal value in each object.

When you check `status`, TypeScript knows the rest. Inside `case "success"`, `data` exists. Anywhere else, it doesn't.

### Watch: impossible states become errors

<video controls preload="metadata" playsinline width="100%" poster="/videos/lesson-37-demo-1.jpg" src="/videos/lesson-37-demo-1.mp4"></video>

*No sound. The explanations are written on the screen.*

## TypeScript protects you

**You can't read data that may not exist:**

```ts
type RequestState =
  | { status: "loading" }
  | { status: "success"; data: string[] };

function count(state: RequestState): number {
  return state.data.length;
}
```

TypeScript reports:

```text
error TS2339: Property 'data' does not exist on type 'RequestState'.
```

**You can't create a wrong state:**

```ts
type RequestState =
  | { status: "loading" }
  | { status: "success"; data: string[] };

const state: RequestState = { status: "loading", data: [] };
```

TypeScript reports:

```text
error TS2353: Object literal may only specify known properties, and 'data' does not exist in type '{ status: "loading"; }'.
```

## Before and after

| | Several optional properties | Discriminated union |
| --- | --- | --- |
| Impossible states | Allowed | Errors |
| Checks | `if (data)`, `if (error)`, in the right order | One clear `switch` |
| A new state is added | Easy to forget a place | TypeScript shows the places, if you use return types or a `never` check |

A good rule to remember: **make impossible states impossible.**

**Java developers:** this is close to sealed interfaces with records and a pattern-matching `switch`.

## More examples

**Payment methods:**

```ts
type Payment =
  | { method: "card"; lastDigits: string }
  | { method: "cash" }
  | { method: "transfer"; bank: string };

function describePayment(payment: Payment): string {
  if (payment.method === "card") return `Card ending in ${payment.lastDigits}`;
  if (payment.method === "transfer") return `Transfer from ${payment.bank}`;
  return "Cash";
}

console.log(describePayment({ method: "card", lastDigits: "4417" }));
```

Expected output:

```text
Card ending in 4417
```

**Actions,** which you will use with `useReducer` in Module 5:

```ts
type Action =
  | { type: "added"; name: string }
  | { type: "removed"; index: number }
  | { type: "cleared" };

function update(cart: string[], action: Action): string[] {
  switch (action.type) {
    case "added":
      return [...cart, action.name];
    case "removed":
      return cart.filter((_, index) => index !== action.index);
    case "cleared":
      return [];
  }
}

let cart = update([], { type: "added", name: "Mouse" });
cart = update(cart, { type: "added", name: "Desk" });
cart = update(cart, { type: "removed", index: 0 });

console.log(cart);
```

Expected output:

```text
[ 'Desk' ]
```

The name `_` is a convention for "I must accept this parameter, but I don't use it."

## How you will use this in React

**State:**

```tsx
const [state, setState] = useState<RequestState>({ status: "loading" });

if (state.status === "loading") return <p>Loading...</p>;
if (state.status === "error") return <p>{state.message}</p>;
return <UserList users={state.data} />;
```

**Props** that depend on each other:

```tsx
type AlertProps =
  | { kind: "info"; text: string }
  | { kind: "confirm"; text: string; onConfirm: () => void };
```

A confirm box without `onConfirm` is now an error, and an info box can't have it.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `status: string` in the members | Use exact literal values |
| Different names for the shared property | It must have the same name in every member |
| Taking the data out before the check | Check `state.status` first, then use `state.data` |

## Exercises

**Exercise 1 (coding).** Describe shapes: a circle with a radius and a rectangle with a width and a height. Write `getArea`.

**Exercise 2.** Improve this type:

```ts
type Login = {
  isLoggedIn: boolean;
  userName?: string;
  loginError?: string;
};
```

**Exercise 3.** You add `{ status: "empty" }` to `RequestState`. The function `show` has the return type `string`. What does TypeScript do?

## Solutions

**Exercise 1**

```ts
type Shape =
  | { kind: "circle"; radius: number }
  | { kind: "rectangle"; width: number; height: number };

function getArea(shape: Shape): number {
  switch (shape.kind) {
    case "circle":
      return Math.PI * shape.radius ** 2;
    case "rectangle":
      return shape.width * shape.height;
  }
}

console.log(getArea({ kind: "circle", radius: 1 }).toFixed(2));
console.log(getArea({ kind: "rectangle", width: 3, height: 4 }));
```

Expected output:

```text
3.14
12
```

**Exercise 2**

```ts
type Login =
  | { status: "loggedOut" }
  | { status: "loggedIn"; userName: string }
  | { status: "failed"; loginError: string };

const login: Login = { status: "loggedIn", userName: "Anna" };

console.log(login.userName);
```

Expected output:

```text
Anna
```

A logged-in user now always has a name.

**Exercise 3.** It reports an error in `show`, because the new case doesn't return a string. This is why the explicit return type is valuable here.

## Chapter 2 review

**Key takeaways**

- A union means "one of", and an intersection means "all of".
- Literal unions replace enums in most new code.
- Use `unknown` instead of `any`, and check before you use the value.
- Normal JavaScript checks narrow a type.
- A discriminated union makes impossible states impossible.

**Terminology**

| Term | Meaning |
| --- | --- |
| Literal type | A type with one exact value |
| Narrowing | Making a type smaller with a check |
| Type guard | A check that narrows |
| Type predicate | `value is Product` as a return type |
| Discriminant | The shared property that tells union members apart |
| Exhaustiveness check | Using `never` to find forgotten cases |

**Knowledge assessment**

1. Which properties can you use on a value of type `A | B` without a check?
2. Why is `unknown` safer than `any`?
3. What does `typeof null` return?
4. What makes a union "discriminated"?

::: details Show the answers
1. Only the properties that both have.
2. You must check the value before you can use it.
3. `"object"`.
4. A shared property with a different literal value in each member.
:::
