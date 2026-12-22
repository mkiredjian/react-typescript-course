# Lesson 66: Reducer and context together

Module 5, Chapter 2. The goal is to build a small state system for a whole feature. This lesson also reviews Chapter 2.

## Why combine them?

- A **reducer** puts all rules in one place.
- A **context** makes the result available everywhere.

Together they give you a shared store without any library. Large apps often use Redux Toolkit or Zustand instead (Module 9), but the idea behind them is the same.

## The plan

A shop has a product list, a cart icon in the header and a cart page. All three need the cart:

```text
CartProvider        state and rules
├── Header          shows the number of items
├── ProductList     adds products
└── CartView        changes and removes items
```

## Step 1: the rules

```ts
// src/cartReducer.ts
export type Product = { id: number; name: string; price: number };
export type CartItem = Product & { quantity: number };

export type CartAction =
  | { type: "added"; product: Product }
  | { type: "removed"; id: number }
  | { type: "cleared" };

export function cartReducer(items: CartItem[], action: CartAction): CartItem[] {
  switch (action.type) {
    case "added": {
      const exists = items.some((item) => item.id === action.product.id);
      return exists
        ? items.map((item) =>
            item.id === action.product.id
              ? { ...item, quantity: item.quantity + 1 }
              : item,
          )
        : [...items, { ...action.product, quantity: 1 }];
    }
    case "removed":
      return items.filter((item) => item.id !== action.id);
    case "cleared":
      return [];
  }
}
```

## Step 2: the provider and the hooks

```tsx
// src/cart.tsx
import { createContext, useContext, useReducer } from "react";
import type { Dispatch, ReactNode } from "react";
import { cartReducer } from "./cartReducer";
import type { CartAction, CartItem } from "./cartReducer";

const CartContext = createContext<CartItem[] | null>(null);
const CartDispatchContext = createContext<Dispatch<CartAction> | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, dispatch] = useReducer(cartReducer, []);

  return (
    <CartContext value={items}>
      <CartDispatchContext value={dispatch}>{children}</CartDispatchContext>
    </CartContext>
  );
}

export function useCart() {
  const items = useContext(CartContext);
  if (items === null) throw new Error("useCart must be used inside CartProvider");

  return {
    items,
    count: items.reduce((sum, item) => sum + item.quantity, 0),
    total: items.reduce((sum, item) => sum + item.price * item.quantity, 0),
  };
}

export function useCartDispatch() {
  const dispatch = useContext(CartDispatchContext);
  if (dispatch === null) {
    throw new Error("useCartDispatch must be used inside CartProvider");
  }
  return dispatch;
}
```

**Why two contexts?** `ProductList` only needs `dispatch`, which never changes. With separate contexts, a change of the items doesn't force components to render that only send actions.

`Dispatch<CartAction>` is React's type for the `dispatch` function.

`useCart` also calculates `count` and `total`. Every component gets the same numbers, and the calculation exists only once.

## Step 3: the components

```tsx
// src/ShopDemo.tsx
import { CartProvider, useCart, useCartDispatch } from "./cart";

const products = [
  { id: 1, name: "Laptop", price: 900 },
  { id: 2, name: "Mouse", price: 20 },
  { id: 3, name: "Desk", price: 300 },
];

function Header() {
  const { count } = useCart();
  return (
    <header className="row">
      <strong>My shop</strong>
      <span>🛒 {count}</span>
    </header>
  );
}

function ProductList() {
  const dispatch = useCartDispatch();
  return (
    <div>
      {products.map((product) => (
        <button key={product.id} onClick={() => dispatch({ type: "added", product })}>
          {product.name}, ${product.price}
        </button>
      ))}
    </div>
  );
}

function CartView() {
  const { items, total } = useCart();
  const dispatch = useCartDispatch();

  if (items.length === 0) return <p>Your cart is empty.</p>;

  return (
    <div className="card">
      {items.map((item) => (
        <p key={item.id}>
          {item.quantity} × {item.name}{" "}
          <button onClick={() => dispatch({ type: "removed", id: item.id })}>
            Remove {item.name}
          </button>
        </p>
      ))}
      <p>
        Total: ${total}{" "}
        <button onClick={() => dispatch({ type: "cleared" })}>Empty cart</button>
      </p>
    </div>
  );
}

function ShopDemo() {
  return (
    <CartProvider>
      <Header />
      <ProductList />
      <CartView />
    </CartProvider>
  );
}

export default ShopDemo;
```

<LiveDemo name="l66-1/ShopDemo" />

Look at `ShopDemo`: there are no props at all. Each component takes exactly what it needs.

## What have we won, and what does it cost?

| Advantages | Disadvantages |
| --- | --- |
| No prop drilling | More files and concepts |
| All rules in one testable function | It is less obvious where data comes from |
| Clear access through `useCart` | Components work only inside the provider |
| No extra library | Every reader renders on every change of the items |

**Don't do this for every piece of data.** For a cart that the whole app uses, it is a good choice. For a form, it would be far too much.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `useCart` in `ShopDemo` itself | The provider is below it, not above. Move the code into a child. |
| Forgetting the provider in tests | Render the component inside `CartProvider` |
| One provider for the whole app with all data | One provider for each topic |

## Exercises

**Exercise 1 (coding).** Add an action `quantityDecreased`. An item with quantity 1 disappears.

**Exercise 2.** Does `ProductList` render when a product is added to the cart?

## Solutions

**Exercise 1**

```ts
case "quantityDecreased":
  return items
    .map((item) =>
      item.id === action.id ? { ...item, quantity: item.quantity - 1 } : item,
    )
    .filter((item) => item.quantity > 0);
```

Also add `| { type: "quantityDecreased"; id: number }` to `CartAction`. If you forget one of the two, TypeScript tells you.

**Exercise 2.** No. It reads only the dispatch context, which doesn't change. `CartProvider` renders, but it receives the same `children` as before, so React skips them.

## Chapter 2 review

**Key takeaways**

- A ref remembers without rendering. It also gives access to HTML elements.
- A reducer is a pure function: state and action in, new state out.
- Context transports a value to all components below the provider.
- Hide a context behind a provider component and a hook.

**Terminology**

| Term | Meaning |
| --- | --- |
| Ref | A box with `current`, invisible for React |
| Reducer | `(state, action) => newState` |
| Action | An object that describes what happened |
| Dispatch | Sending an action |
| Provider | The component that offers a context value |

**Knowledge assessment**

1. Which hook do you use for the id of a timer?
2. May a reducer send a request?
3. Which provider does `useContext` use if there are several?
4. Does context replace `useState`?

::: details Show the answers
1. `useRef`.
2. No. It must be pure.
3. The nearest one above the component.
4. No. It only transports a value. The state still needs a home.
:::
