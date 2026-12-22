# Lesson 64: useReducer

Module 5, Chapter 2. The goal is to manage complex state in one central place.

## What problem does it solve?

A component with many event handlers and several states becomes hard to follow. The rules for changing the data are spread over the whole file.

A **reducer** collects all rules in one function outside the component:

```text
(current state, action) → new state
```

Think of a bank. You don't open the safe yourself. You fill in a form ("deposit 50"), and the clerk changes the balance according to the rules. The form is the **action**, and the clerk is the **reducer**.

You have already written one: `updateCart` in Lesson 44.

## Example 1: a counter

```tsx
// src/ReducerCounter.tsx
import { useReducer } from "react";

type Action =
  | { type: "added"; amount: number }
  | { type: "reset" };

function counterReducer(count: number, action: Action): number {
  switch (action.type) {
    case "added":
      return count + action.amount;
    case "reset":
      return 0;
  }
}

function ReducerCounter() {
  const [count, dispatch] = useReducer(counterReducer, 0);

  return (
    <div>
      <p>Count: {count}</p>
      <button onClick={() => dispatch({ type: "added", amount: 1 })}>+1</button>
      <button onClick={() => dispatch({ type: "added", amount: 10 })}>+10</button>
      <button onClick={() => dispatch({ type: "reset" })}>Reset</button>
    </div>
  );
}

export default ReducerCounter;
```

<LiveDemo name="l64-1/ReducerCounter" />

**Line by line:**

1. `Action` lists everything that can happen. It is a discriminated union (Lesson 37).
2. `counterReducer` receives the current state and an action, and returns the new state.
3. `useReducer(counterReducer, 0)` returns the state and a function called `dispatch`.
4. `dispatch({ type: "added", amount: 1 })` sends an action. React calls the reducer and renders with the result.

For a simple counter, this is too much code. `useState` is better there. The advantage appears when the logic grows.

## Example 2: a shopping cart

```ts
// src/cartReducer.ts
export type CartItem = { id: number; name: string; price: number; quantity: number };

export type CartAction =
  | { type: "added"; product: Omit<CartItem, "quantity"> }
  | { type: "quantityChanged"; id: number; quantity: number }
  | { type: "removed"; id: number }
  | { type: "cleared" };

export function cartReducer(items: CartItem[], action: CartAction): CartItem[] {
  switch (action.type) {
    case "added": {
      const exists = items.some((item) => item.id === action.product.id);
      if (!exists) return [...items, { ...action.product, quantity: 1 }];

      return items.map((item) =>
        item.id === action.product.id ? { ...item, quantity: item.quantity + 1 } : item,
      );
    }
    case "quantityChanged":
      if (action.quantity <= 0) return items.filter((item) => item.id !== action.id);

      return items.map((item) =>
        item.id === action.id ? { ...item, quantity: action.quantity } : item,
      );
    case "removed":
      return items.filter((item) => item.id !== action.id);
    case "cleared":
      return [];
  }
}
```

```tsx
// src/ReducerCart.tsx
import { useReducer } from "react";
import { cartReducer } from "./cartReducer";

const products = [
  { id: 1, name: "Laptop", price: 900 },
  { id: 2, name: "Mouse", price: 20 },
];

function ReducerCart() {
  const [items, dispatch] = useReducer(cartReducer, []);
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <div>
      {products.map((product) => (
        <button key={product.id} onClick={() => dispatch({ type: "added", product })}>
          Add {product.name}
        </button>
      ))}
      <button onClick={() => dispatch({ type: "cleared" })} disabled={items.length === 0}>
        Empty cart
      </button>
      <ul>
        {items.map((item) => (
          <li key={item.id}>
            {item.name}{" "}
            <input
              type="number"
              min={0}
              value={item.quantity}
              aria-label={`Quantity of ${item.name}`}
              onChange={(event) =>
                dispatch({
                  type: "quantityChanged",
                  id: item.id,
                  quantity: Number(event.target.value),
                })
              }
            />
            <button onClick={() => dispatch({ type: "removed", id: item.id })}>
              Remove {item.name}
            </button>
          </li>
        ))}
      </ul>
      <p>Total: ${total}</p>
    </div>
  );
}

export default ReducerCart;
```

<LiveDemo name="l64-2/ReducerCart" />

Compare it with the cart in Lesson 53:

- The component only says **what happened**. It doesn't know the rules.
- All rules are in one file, without React. You can test them like any normal function.
- Actions are named after the event, in the past: `added`, not `setItems`. When you read the actions, you understand what the app can do.

## Example 3: states that belong together

```tsx
// src/ReducerForm.tsx
import { useReducer } from "react";
import type { SubmitEvent } from "react";

type State = {
  email: string;
  status: "editing" | "sending" | "sent";
  error: string | null;
};

type Action =
  | { type: "emailChanged"; email: string }
  | { type: "submitFailed"; error: string }
  | { type: "submitStarted" }
  | { type: "submitSucceeded" };

const initialState: State = { email: "", status: "editing", error: null };

function formReducer(state: State, action: Action): State {
  switch (action.type) {
    case "emailChanged":
      return { ...state, email: action.email, error: null };
    case "submitStarted":
      return { ...state, status: "sending", error: null };
    case "submitFailed":
      return { ...state, status: "editing", error: action.error };
    case "submitSucceeded":
      return { ...initialState, status: "sent" };
  }
}

const sendEmail = async (email: string) => {
  await new Promise((resolve) => setTimeout(resolve, 800));
  if (!email.includes("@")) throw new Error("This is not an email address");
};

function ReducerForm() {
  const [state, dispatch] = useReducer(formReducer, initialState);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    dispatch({ type: "submitStarted" });
    try {
      await sendEmail(state.email);
      dispatch({ type: "submitSucceeded" });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      dispatch({ type: "submitFailed", error: message });
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <label>
        Newsletter{" "}
        <input
          value={state.email}
          onChange={(event) => dispatch({ type: "emailChanged", email: event.target.value })}
        />
      </label>
      <button type="submit" disabled={state.status === "sending"}>
        {state.status === "sending" ? "Sending..." : "Subscribe"}
      </button>
      {state.error && <p className="error">{state.error}</p>}
      {state.status === "sent" && <p role="status">Thank you!</p>}
    </form>
  );
}

export default ReducerForm;
```

<LiveDemo name="l64-3/ReducerForm" />

Try it with a wrong address first. One action, `submitFailed`, changes the status and the error **together**. With three separate `useState` calls, one of them is easily forgotten.

The request itself is **not** in the reducer. It is in the event handler.

## Rules for reducers

1. **Pure:** no requests, no timers, no random numbers. `StrictMode` calls the reducer twice to find mistakes.
2. **No mutation:** return a new state.
3. **One action describes one thing that the user did**, even if several values change.

## `useState` or `useReducer`?

| Situation | Choose |
| --- | --- |
| One or two independent values | `useState` |
| Several values that change together | `useReducer` |
| Many ways to change the same data | `useReducer` |
| You want to test the logic without React | `useReducer` |

Both do the same thing in the end. You can change from one to the other at any time.

## How does it work inside?

`dispatch` stores the action and plans a render. During the next render, React calls your reducer with the newest state and the action. So `dispatch`, like a setter, doesn't change the state in the current render. `dispatch` is always the same function, so it is safe in dependency arrays.

## Types

In React 19, you write only the types of the reducer's parameters. `useReducer(cartReducer, [])` infers the rest. Older code often contains `useReducer<Reducer<State, Action>>(...)`, which you no longer need.

If the function has the return type `State`, TypeScript finds forgotten actions, because a missing case would return `undefined`.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `items.push(...)` in the reducer | Return a new array |
| `fetch` in the reducer | Do it in the event handler, then dispatch the result |
| `dispatch("reset")` instead of `dispatch({ type: "reset" })` | An action is an object here |
| `{ ...state }` forgotten | The other values are lost. TypeScript warns you. |

## Exercises

**Exercise 1 (coding).** Write a reducer with undo: the state contains `past` and `present`. Actions: `changed` and `undone`.

**Exercise 2.** Which is the better action: `{ type: "setStatus", status: "paid" }` or `{ type: "orderPaid" }`?

## Solutions

**Exercise 1**

```tsx
// src/UndoText.tsx
import { useReducer } from "react";

type State = { past: string[]; present: string };
type Action = { type: "changed"; text: string } | { type: "undone" };

function undoReducer(state: State, action: Action): State {
  switch (action.type) {
    case "changed":
      return { past: [...state.past, state.present], present: action.text };
    case "undone": {
      const previous = state.past.at(-1);
      if (previous === undefined) return state;
      return { past: state.past.slice(0, -1), present: previous };
    }
  }
}

function UndoText() {
  const [state, dispatch] = useReducer(undoReducer, { past: [], present: "" });

  return (
    <div>
      <input
        value={state.present}
        aria-label="Text with undo"
        onChange={(event) => dispatch({ type: "changed", text: event.target.value })}
      />
      <button
        onClick={() => dispatch({ type: "undone" })}
        disabled={state.past.length === 0}
      >
        Undo ({state.past.length})
      </button>
    </div>
  );
}

export default UndoText;
```

<LiveDemo name="l64-4/UndoText" />

This is so simple only because we never change old values. Immutability gives you the history for free.

**Exercise 2.** `orderPaid`. It says what happened, and the reducer decides what that means. Perhaps it later also stores the date. With `setStatus`, the rules move back into the components.
