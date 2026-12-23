# Lesson 107: Redux Toolkit, the first store

Module 9, Chapter 2. The goal is to understand the idea of Redux and to write a store with modern code.

## What is Redux?

Redux is the oldest of the popular state libraries, and many companies use it. Its idea is strict:

1. There is **one store** for the whole app.
2. The state is changed only by sending an **action**: a description of what happened.
3. **Reducers** are pure functions that calculate the new state.

You already know actions and reducers from `useReducer` (Lesson 64). Redux makes them available for the whole app.

```text
        click
          │
          ▼
dispatch(productAdded(laptop))          an action: what happened
          │
          ▼
reducer(state, action) → new state      the rules
          │
          ▼
selectors: who is affected?
          │
          ▼
these components render
```

The data always flows in one direction. So for each change you can answer the question "why is this value here?"

<video controls preload="none" poster="/videos/lesson-107-demo-1.jpg" src="/videos/lesson-107-demo-1.mp4"></video>

## Old Redux and Redux Toolkit

Many tutorials still show the old way, with constants, `switch`, and `createStore`. It needed so much code that people complained about it for years.

| Old | Redux Toolkit |
| --- | --- |
| `const ADD = "cart/add"` | Generated |
| Functions that create actions | Generated |
| `switch (action.type)` | `createSlice` |
| `return { ...state, items: [...state.items, item] }` | `state.items.push(item)` |
| `connect(mapStateToProps)` | `useSelector` and `useDispatch` |
| `createStore` | `configureStore` |

**Redux Toolkit** (RTK) is the official way today. If you see `createStore` or `connect` in a tutorial, look for a newer one.

```powershell
npm install @reduxjs/toolkit react-redux
```

## Step 1: a slice

A **slice** is one topic of the state: its start value and its reducers.

```ts
// src/cartSlice.ts
import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";

export type Product = { id: number; name: string; price: number };
export type CartItem = Product & { quantity: number };

type CartState = { items: CartItem[] };

const initialState: CartState = { items: [] };

const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {
    productAdded(state, action: PayloadAction<Product>) {
      const existing = state.items.find((item) => item.id === action.payload.id);
      if (existing) {
        existing.quantity += 1;
      } else {
        state.items.push({ ...action.payload, quantity: 1 });
      }
    },
    itemRemoved(state, action: PayloadAction<number>) {
      state.items = state.items.filter((item) => item.id !== action.payload);
    },
    cartCleared(state) {
      state.items = [];
    },
  },
});

export const { productAdded, itemRemoved, cartCleared } = cartSlice.actions;
export default cartSlice.reducer;
```

### Wait, isn't that a mutation?

`existing.quantity += 1` and `push` look like a broken rule. But `state` isn't the real state here. The library **Immer** gives you a **draft**, writes down all your changes, and creates a new, immutable object from them.

```text
old state ──► draft ──► your changes ──► Immer ──► new state
   │                                                    
   └── never changed
```

Compare it with Lesson 66: the same rule needed `some`, `map`, a condition and two spreads.

**Two rules for Immer:**

- Change the draft, **or** return a new value. Not both in the same function.
- This works only inside `createSlice`. In a normal component, `state.items.push(...)` is still a mistake.

### Names of actions

Write what **happened** (`productAdded`, `cartCleared`), not what should be set (`setItems`). Then the list of actions reads like a diary of the app, and several slices can react to the same event.

`createSlice` creates a function for each reducer. `productAdded(laptop)` returns:

```ts
{ type: "cart/productAdded", payload: { id: 1, name: "Laptop", price: 900 } }
```

`PayloadAction<Product>` is the type of this object. If you call `productAdded("Laptop")`, TypeScript reports an error.

## Step 2: the store

```ts
// src/store.ts
import { configureStore } from "@reduxjs/toolkit";
import cartReducer from "./cartSlice";

export const store = configureStore({
  reducer: {
    cart: cartReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
```

- Each key in `reducer` is a part of the state. Here the state is `{ cart: { items: [] } }`.
- `RootState` is calculated from the store. When you add a slice, the type grows automatically.

`configureStore` also turns on useful checks during development. If you change the state outside of a reducer, you get an error immediately.

## Step 3: hooks with types

```ts
// src/hooks.ts
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "./store";

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
```

`useSelector` doesn't know your store. These two versions know it, so you never have to write `(state: RootState)`. Use only these two in your components.

## Step 4: components

```tsx
// src/ReduxShop.tsx
import { Provider } from "react-redux";
import { cartCleared, itemRemoved, productAdded } from "./cartSlice";
import { useAppDispatch, useAppSelector } from "./hooks";
import { store } from "./store";

const products = [
  { id: 1, name: "Laptop", price: 900 },
  { id: 2, name: "Mouse", price: 20 },
  { id: 3, name: "Desk", price: 300 },
];

function Header() {
  const count = useAppSelector((state) =>
    state.cart.items.reduce((sum, item) => sum + item.quantity, 0),
  );
  return (
    <header className="row">
      <strong>My shop</strong>
      <span>🛒 {count}</span>
    </header>
  );
}

function ProductList() {
  const dispatch = useAppDispatch();
  return (
    <div>
      {products.map((product) => (
        <button key={product.id} onClick={() => dispatch(productAdded(product))}>
          {product.name}, ${product.price}
        </button>
      ))}
    </div>
  );
}

function CartView() {
  const items = useAppSelector((state) => state.cart.items);
  const dispatch = useAppDispatch();

  if (items.length === 0) return <p>Your cart is empty.</p>;

  return (
    <div className="card">
      {items.map((item) => (
        <p key={item.id}>
          {item.quantity} × {item.name}{" "}
          <button onClick={() => dispatch(itemRemoved(item.id))}>Remove {item.name}</button>
        </p>
      ))}
      <button onClick={() => dispatch(cartCleared())}>Empty cart</button>
    </div>
  );
}

function ReduxShop() {
  return (
    <Provider store={store}>
      <Header />
      <ProductList />
      <CartView />
    </Provider>
  );
}

export default ReduxShop;
```

<LiveDemo name="l107-1/ReduxShop" />

In your app, the `Provider` is in `main.tsx`, around `<App />`. It is a context, but it transports only the **store**, which never changes. The values come through selectors, so the problem from Lesson 106 doesn't exist.

**A common confusion:** `productAdded(product)` alone does nothing. It only creates an object. You must `dispatch` it.

## The DevTools

Install the browser extension **Redux DevTools**. No code is needed, because `configureStore` connects it.

You see each action, the state before and after it, and the exact difference. You can also jump back to an earlier state ("time travel"). For complicated bugs, this is the strongest argument for Redux.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| Calling the action without `dispatch` | `dispatch(cartCleared())` |
| `dispatch(cartCleared)` without parentheses | Call it, so that it creates the action |
| A request or `Math.random()` in a reducer | Reducers are pure. See Lesson 109 |
| A `Date`, `Map` or class in the state | Use plain data. RTK warns: "A non-serializable value was detected" |
| Changing the draft **and** returning something | Only one of them |

## Exercises

**Exercise 1.** Write a slice `counter` with `incremented`, `decremented` and `amountAdded(amount)`.

**Exercise 2.** What is wrong?

```ts
quantityChanged(state, action: PayloadAction<{ id: number; quantity: number }>) {
  const { id, quantity } = action.payload;
  let item = state.items.find((entry) => entry.id === id);
  if (item) item = { ...item, quantity };
}
```

**Exercise 3.** The marketing team wants the cart to be emptied when a user logs out. The slice `auth` has the action `loggedOut`. How do you connect them?

## Solutions

**Exercise 1.**

```ts
const counterSlice = createSlice({
  name: "counter",
  initialState: { value: 0 },
  reducers: {
    incremented(state) {
      state.value += 1;
    },
    decremented(state) {
      state.value -= 1;
    },
    amountAdded(state, action: PayloadAction<number>) {
      state.value += action.payload;
    },
  },
});
```

**Exercise 2.** `item = { ... }` gives the **local variable** a new value. The draft isn't changed, so nothing happens. Write `if (item) item.quantity = quantity;`.

**Exercise 3.** A slice can react to actions of other slices with `extraReducers`:

```ts
extraReducers: (builder) => {
  builder.addCase(loggedOut, (state) => {
    state.items = [];
  });
},
```

The logout doesn't need to know about the cart. This is the advantage of actions that describe events.
