# Lesson 50: Events in React

Module 4, Chapter 3. The goal is to react to clicks, typing and other actions, with correct types.

## A simple example

```tsx
// src/HelloButton.tsx
function HelloButton() {
  function handleClick() {
    alert("Hello!");
  }

  return <button onClick={handleClick}>Say hello</button>;
}

export default HelloButton;
```

- `onClick` is the event. React names use camelCase.
- `handleClick` is the **event handler**. By convention, its name starts with `handle`.
- We pass the function **without parentheses**. React calls it after the click.

| Code | What happens |
| --- | --- |
| `onClick={handleClick}` | Correct: React calls it after a click |
| `onClick={handleClick()}` | Wrong: it runs immediately, while rendering |
| `onClick={() => handleClick()}` | Correct, but longer than necessary |
| `onClick={() => remove(5)}` | Correct: use this form to send an argument |

## Typing the event

If you write the function directly in the JSX, TypeScript knows the type of the event:

```tsx
<input onChange={(event) => console.log(event.target.value)} />
```

If you write the function separately, you must add the type:

```tsx
// src/NameInput.tsx
import { useState } from "react";
import type { ChangeEvent, KeyboardEvent } from "react";

function NameInput() {
  const [name, setName] = useState("");
  const [message, setMessage] = useState("Type your name and press Enter");

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    setName(event.target.value);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      setMessage(`Hello, ${name}!`);
    }
  }

  return (
    <div>
      <label>
        Name{" "}
        <input value={name} onChange={handleChange} onKeyDown={handleKeyDown} />
      </label>
      <p>{message}</p>
    </div>
  );
}

export default NameInput;
```

<LiveDemo name="l50-1/NameInput" />

`ChangeEvent<HTMLInputElement>` means: "a change event from an input element." The part in `< >` says which HTML element it is, so TypeScript knows that `event.target.value` exists. (`useState` comes in the next lesson.)

### The most common event types

| Prop | Type of the event |
| --- | --- |
| `onClick` | `MouseEvent<HTMLButtonElement>` |
| `onChange` on an input | `ChangeEvent<HTMLInputElement>` |
| `onChange` on a dropdown | `ChangeEvent<HTMLSelectElement>` |
| `onSubmit` | `SubmitEvent<HTMLFormElement>` |
| `onKeyDown` | `KeyboardEvent<HTMLInputElement>` |
| `onFocus`, `onBlur` | `FocusEvent<HTMLInputElement>` |

**You don't have to remember them.** Write `onChange={(event) => ...}` in the JSX, hold the mouse over `event` in VS Code, and copy the type.

::: warning Old tutorials use FormEvent
Many tutorials write `FormEvent<HTMLFormElement>` for `onSubmit`. Current React types mark `FormEvent` as deprecated. Use `SubmitEvent` instead. Always import these types from `react`, because the browser has its own types with the same names.
:::

### `target` or `currentTarget`?

- `event.target` is the element where the event **started**.
- `event.currentTarget` is the element that **has the handler**.

If you click an icon inside a button, `target` is the icon and `currentTarget` is the button. For a click on a button, `currentTarget` is the safer choice.

## Events as props

A child component doesn't decide what happens. It tells the parent, and the parent decides:

```tsx
// src/ProductItem.tsx
type ProductItemProps = {
  name: string;
  onAdd: () => void;
  onRate: (stars: number) => void;
};

function ProductItem({ name, onAdd, onRate }: ProductItemProps) {
  return (
    <div className="card">
      <strong>{name}</strong>{" "}
      <button onClick={onAdd}>Add to cart</button>
      <button onClick={() => onRate(5)}>Give 5 stars</button>
    </div>
  );
}

export default ProductItem;
```

```tsx
// src/App.tsx
import { useState } from "react";
import ProductItem from "./ProductItem";

function App() {
  const [message, setMessage] = useState("Nothing happened yet");

  return (
    <main>
      <ProductItem
        name="Laptop"
        onAdd={() => setMessage("Laptop added")}
        onRate={(stars) => setMessage(`Laptop: ${stars} stars`)}
      />
      <ProductItem
        name="Mouse"
        onAdd={() => setMessage("Mouse added")}
        onRate={(stars) => setMessage(`Mouse: ${stars} stars`)}
      />
      <p>{message}</p>
    </main>
  );
}

export default App;
```

<LiveDemo name="l50-2/App" />

**Data goes down through props, and events go up through functions.** This is the basic pattern of every React app:

```text
        App
   name │   ▲ onAdd()
        ▼   │
     ProductItem
```

The names matter: props that receive a function start with `on` (`onAdd`), and the functions themselves start with `handle` (`handleAdd`).

## Stopping the default action and bubbling

These work as in Lesson 28:

- `event.preventDefault()` stops the browser's own action, such as reloading the page after a form is sent.
- `event.stopPropagation()` stops the event from reaching the parents.

```tsx
<div onClick={openDetails}>
  Laptop
  <button
    onClick={(event) => {
      event.stopPropagation();
      deleteProduct();
    }}
  >
    Delete
  </button>
</div>
```

Without `stopPropagation`, a click on "Delete" would also open the details.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `onClick={save()}` | `onClick={save}` |
| `<div onClick={...}>` as a button | Use `<button>`. It works with the keyboard and screen readers. |
| `event: any` | Look up the type with the mouse in VS Code |
| `onClick` on your own component does nothing | Your component must accept the prop and give it to a real element |

## Exercises

**Exercise 1.** What is wrong, and what happens?

```tsx
<button onClick={alert("Saved")}>Save</button>
```

**Exercise 2 (coding).** Write `ConfirmBox` with a question and the functions `onYes` and `onNo`.

**Exercise 3 (coding).** Write the type of `handleSelect` for `<select onChange={handleSelect}>`.

## Solutions

**Exercise 1.** `alert` runs while the page renders, not after a click. TypeScript reports an error too, because `alert` returns nothing and `onClick` needs a function. Write `onClick={() => alert("Saved")}`.

**Exercise 2**

```tsx
// src/ConfirmBox.tsx
type ConfirmBoxProps = {
  question: string;
  onYes: () => void;
  onNo: () => void;
};

function ConfirmBox({ question, onYes, onNo }: ConfirmBoxProps) {
  return (
    <div className="card">
      <p>{question}</p>
      <button onClick={onYes}>Yes</button>
      <button onClick={onNo}>No</button>
    </div>
  );
}

export default ConfirmBox;
```

**Exercise 3.** `function handleSelect(event: ChangeEvent<HTMLSelectElement>) { ... }`
