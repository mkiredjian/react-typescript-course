# Lesson 3: How React and TypeScript work together

Module 1, Chapter 1. The goal is to see what each tool does, and what TypeScript adds to a React component. This lesson also reviews Chapter 1.

## Who does what?

A React + TypeScript project uses three main tools. Each has its own job:

| Tool | Its job | When it works |
| --- | --- | --- |
| **TypeScript** | Checks that your code uses data correctly | While you write, and when you build |
| **Vite** | Prepares your files for the browser | While you develop, and when you build |
| **React** | Shows the UI and updates it | In the user's browser |

**Vite** (pronounced "veet") is a development tool. It starts a local website for you and, later, creates the final files for production.

## Why does React need types?

A component is a function that returns UI. Like any function, it can receive values. In React, these values are called **props** (short for "properties").

In plain JavaScript, nothing describes which props a component needs:

```jsx
function Price({ amount }) {
  return <strong>${amount.toFixed(2)}</strong>;
}
```

`toFixed(2)` formats a number with two decimals, and only numbers have it. If someone sends text, the component crashes in the user's browser. TypeScript finds that mistake in your editor instead.

## A typed component

```tsx
// src/Price.tsx
type PriceProps = {
  amount: number;
};

function Price({ amount }: PriceProps) {
  return <strong>${amount.toFixed(2)}</strong>;
}

export default Price;
```

**Line by line:**

1. `type PriceProps` describes the props. This component needs one, called `amount`, and it must be a number.
2. `{ amount }` takes `amount` out of the props object. This is **destructuring**, which Lesson 20 explains.
3. `: PriceProps` connects the description to the component.
4. `$` is an ordinary dollar sign. `{amount.toFixed(2)}` inserts the formatted number.

Now another component can use it like an HTML tag:

```tsx
// src/App.tsx
import Price from "./Price";

function App() {
  return (
    <main>
      <h1>Laptop</h1>
      <Price amount={900} />
    </main>
  );
}

export default App;
```

What the browser shows:

```text
Laptop
$900.00
```

Notice the two ways to send a prop:

| Code | What is sent |
| --- | --- |
| `amount={900}` | The number 900. Curly braces contain a JavaScript value. |
| `amount="900"` | The text "900". Quotes always send text. |

## What TypeScript catches

Both of these lines are wrong:

```tsx
<Price amount="900" />
<Price />
```

TypeScript reports:

```text
error TS2322: Type 'string' is not assignable to type 'number'.
error TS2741: Property 'amount' is missing in type '{}' but required in type 'PriceProps'.
```

The first line sends text instead of a number. The second forgets the prop.

### Watch: a component that explains its own mistakes

<video controls preload="metadata" playsinline width="100%" poster="/videos/lesson-03-demo-1.jpg" src="/videos/lesson-03-demo-1.mp4"></video>

*No sound. The explanations are written on the screen.*

## What happens to your code?

1. You write `Price.tsx`.
2. The types are removed, because browsers don't understand them.
3. JSX is changed into normal function calls, because browsers don't understand JSX either.
4. The browser runs the resulting JavaScript.

This is the JavaScript created from `Price.tsx`:

```js
import { jsxs as _jsxs } from "react/jsx-runtime";
function Price({ amount }) {
    return _jsxs("strong", { children: ["$", amount.toFixed(2)] });
}
export default Price;
```

You never write this yourself. It is useful to know that **JSX is only a comfortable way to write function calls**.

### A surprise: Vite doesn't check types

To stay fast, Vite removes the types **without checking them**. This means:

- `npm run dev` shows your page even when the code has type errors.
- Your editor shows the errors, because it runs TypeScript itself.
- `npm run build` checks the types first and stops if it finds an error.

So never ignore the red lines in your editor just because the page still works.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| Writing JSX in a `.ts` file | Use the `.tsx` extension |
| `amount="900"` for a number | Use braces: `amount={900}` |
| "The page works, so the types must be fine" | Look at the editor, or run `npm run build` |
| Component names that start with a small letter, such as `price` | Use `Price`. React treats lowercase tags as HTML elements. |

## Exercises

**Exercise 1.** Which tool does each job: TypeScript, Vite or React?

- a) Updates the screen after a click.
- b) Reports that a prop is missing.
- c) Starts a local website while you develop.

**Exercise 2 (coding).** Write a `Greeting` component with a `name` prop (text) and an `age` prop (number). It shows `Hello Anna, you are 30.`

**Exercise 3.** Which uses of `Greeting` are wrong, and why?

```tsx
<Greeting name="Anna" age={30} />
<Greeting name="Anna" age="30" />
<Greeting name={Anna} age={30} />
```

You can test your answers at [vite.new/react-ts](https://vite.new/react-ts).

## Solutions

### Exercise 1

a) React. b) TypeScript. c) Vite.

### Exercise 2

```tsx
// src/Greeting.tsx
type GreetingProps = {
  name: string;
  age: number;
};

function Greeting({ name, age }: GreetingProps) {
  return (
    <p>
      Hello {name}, you are {age}.
    </p>
  );
}

export default Greeting;
```

### Exercise 3

- The first is correct.
- The second sends the text `"30"`, but `age` must be a number.
- The third is wrong because `{Anna}` means "the variable called Anna", and no such variable exists. Text needs quotes.

## Chapter 1 review

**Key takeaways**

- React describes the UI for the current state and updates the DOM for you.
- TypeScript checks your code before it runs. Its types are then removed.
- In React, typed props describe exactly what a component needs.
- Vite runs your project but doesn't check types.

**Terminology**

| Term | Meaning |
| --- | --- |
| DOM | The browser's tree of page elements |
| State | Data that can change while the app runs |
| Component | A function that returns UI |
| Props | Values given to a component |
| JSX / TSX | HTML-like syntax inside JavaScript / TypeScript |
| Render | React calling your component to get its UI |
| Type inference | TypeScript working out a type from a value |

**Knowledge assessment.** Answer before you open the solutions.

1. What does `UI = f(state)` mean?
2. Why does `count = count + 1` not update a React screen?
3. When do TypeScript types exist: while you write, while the app runs, or both?
4. Your page works in the browser, but the editor shows a type error. How is that possible?

::: details Show the answers
1. The screen is the result of a function that receives the current state.
2. React isn't told about the change. You must use the setter function, such as `setCount`.
3. Only while you write and build. They are removed before the app runs.
4. Vite removes the types without checking them, so the page can run even though the code has type errors.
:::
