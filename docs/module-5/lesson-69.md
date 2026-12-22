# Lesson 69: useId and other hooks

Module 5, Chapter 3. The goal is to use `useId` for accessible forms, and to know what the remaining hooks are for. This lesson also reviews Chapter 3.

## `useId`: what problem does it solve?

HTML connects elements with ids: a label with its input, or an error message with a field. An id must be unique on the page.

**Original:**

```tsx
function EmailField() {
  return (
    <>
      <label htmlFor="email">Email</label>
      <input id="email" />
    </>
  );
}
```

If you use `EmailField` twice, both inputs have the id `email`. A click on the second label selects the **first** input, and screen readers are confused.

**Improved:**

```tsx
// src/EmailField.tsx
import { useId } from "react";

function EmailField({ label }: { label: string }) {
  const id = useId();

  return (
    <p>
      <label htmlFor={id}>{label}</label> <input id={id} type="email" />
    </p>
  );
}

function EmailForm() {
  return (
    <div>
      <EmailField label="Private email" />
      <EmailField label="Work email" />
    </div>
  );
}

export { EmailForm as default };
```

<LiveDemo name="l69-1/EmailField" />

**The difference:** each component gets its own id. Click on the labels to test it.

## Example 2: several ids from one

```tsx
// src/PasswordField.tsx
import { useId, useState } from "react";

function PasswordField() {
  const id = useId();
  const [value, setValue] = useState("");
  const isTooShort = value.length > 0 && value.length < 8;

  return (
    <div>
      <label htmlFor={`${id}-input`}>Password</label>{" "}
      <input
        id={`${id}-input`}
        type="password"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        aria-describedby={`${id}-hint`}
        aria-invalid={isTooShort}
      />
      <p id={`${id}-hint`} className={isTooShort ? "error" : "hint"}>
        At least 8 characters
      </p>
    </div>
  );
}

export default PasswordField;
```

<LiveDemo name="l69-2/PasswordField" />

You need only one `useId` for each component. Add an ending for each element.

## Example 3: a group of radio buttons

```tsx
// src/RatingGroup.tsx
import { useId, useState } from "react";

function RatingGroup({ question }: { question: string }) {
  const name = useId();
  const [value, setValue] = useState("");

  return (
    <fieldset>
      <legend>{question}</legend>
      {["bad", "okay", "good"].map((option) => (
        <label key={option}>
          <input
            type="radio"
            name={name}
            value={option}
            checked={value === option}
            onChange={(event) => setValue(event.target.value)}
          />{" "}
          {option}{" "}
        </label>
      ))}
    </fieldset>
  );
}

function Survey() {
  return (
    <div>
      <RatingGroup question="How is the course?" />
      <RatingGroup question="How is your coffee?" />
    </div>
  );
}

export { Survey as default };
```

<LiveDemo name="l69-3/RatingGroup" />

Radio buttons with the same `name` form one group. With a fixed name, both questions would share one answer.

### Rules for `useId`

- **Never use it as a key in a list.** Keys come from your data.
- Don't use it as an id for new data. Use `crypto.randomUUID()` for that.
- **How it works:** the id comes from the position of the component in the tree. So it is the same on the server and in the browser, which a counter or a random number can't guarantee.
- **Alternative:** put the input inside the label, `<label>Email <input /></label>`. Then you don't need an id at all.

## Overview of the other hooks

You won't need these every day, but you should recognize them.

| Hook | What it is for | More about it |
| --- | --- | --- |
| `useTransition` | Marks a slow update as "not urgent", so typing stays smooth | Module 6 |
| `useDeferredValue` | Lets a slow part of the page follow a little later | Module 6 |
| `useLayoutEffect` | Like `useEffect`, but before the browser paints. For measuring elements. | Below |
| `useActionState` | State and pending status for a form action | Module 11 |
| `useOptimistic` | Shows the expected result before the server answers | Module 8 |
| `useSyncExternalStore` | Connects React to a store outside React. For library authors. | Module 9 |
| `useEffectEvent` | Reads the newest values in an effect | Lesson 62 |
| `useImperativeHandle` | Limits what a parent can do with a ref | Rare |
| `useDebugValue` | Shows a label for your hook in React Developer Tools | Rare |

### `useLayoutEffect`

`useEffect` usually runs **after** the browser has painted. If you measure an element there and then move it, the user may see it jump. `useLayoutEffect` runs **before** the browser paints:

```tsx
useLayoutEffect(() => {
  const { height } = tooltipRef.current!.getBoundingClientRect();
  setTooltipHeight(height);
}, []);
```

It blocks the painting, so use it only for measuring. In all other cases, use `useEffect`.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `key={useId()}` | Use an id from your data. Calling a hook in `map` also breaks the rules. |
| `useLayoutEffect` as the default | Use `useEffect` |
| `document.querySelector` with an id from `useId` | Use a ref |

## Exercises

**Exercise 1.** Why is `Math.random()` a bad id for a label?

**Exercise 2.** You need an id for a new to-do task. `useId` or `crypto.randomUUID()`?

## Solutions

**Exercise 1.** It creates a new id in every render, and it makes the component impure. If the server also renders the page, the ids don't match.

**Exercise 2.** `crypto.randomUUID()`. The id belongs to your data, not to a component.

## Chapter 3 review

**Key takeaways**

- `useMemo` saves a result, and `useCallback` saves a function.
- `memo` skips a render if all props are the same.
- These tools are only for speed. Measure first, or use the React Compiler.
- `useId` creates ids for accessibility, not for data.

**Terminology**

| Term | Meaning |
| --- | --- |
| Memoization | Saving a result to avoid repeating work |
| Stable | The same object or function in each render |
| React Compiler | A build tool that adds memoization automatically |
| Profiler | A tool that measures rendering |

**Knowledge assessment**

1. What is the difference between `useMemo` and `useCallback`?
2. Does `useCallback` alone make a component faster?
3. Must your code work without `useMemo`?

::: details Show the answers
1. `useMemo` remembers the result of a function, and `useCallback` remembers the function.
2. No. It helps only together with `memo` or as a dependency.
3. Yes. It is only an optimization.
:::
