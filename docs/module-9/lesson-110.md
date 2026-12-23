# Lesson 110: Zustand

Module 9, Chapter 3. The goal is to build a global store with very little code.

## What is it?

**Zustand** (the German word for "state") is a small library with the idea from Lesson 106: a store outside of React, and selectors that choose what a component needs.

```powershell
npm install zustand
```

Compared with Redux there are no slices, no actions to dispatch, and no provider.

## The cart once more

```ts
// src/cartStore.ts
import { create } from "zustand";

export type Product = { id: number; name: string; price: number };
export type CartItem = Product & { quantity: number };

type CartStore = {
  items: CartItem[];
  addProduct: (product: Product) => void;
  removeItem: (id: number) => void;
  clear: () => void;
};

export const useCartStore = create<CartStore>()((set) => ({
  items: [],

  addProduct: (product) =>
    set((state) => {
      const exists = state.items.some((item) => item.id === product.id);
      return {
        items: exists
          ? state.items.map((item) =>
              item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item,
            )
          : [...state.items, { ...product, quantity: 1 }],
      };
    }),

  removeItem: (id) =>
    set((state) => ({ items: state.items.filter((item) => item.id !== id) })),

  clear: () => set({ items: [] }),
}));

export const selectCount = (state: CartStore) =>
  state.items.reduce((sum, item) => sum + item.quantity, 0);
```

**Line by line:**

1. The type `CartStore` contains the data **and** the functions. Both are in the same object.
2. `create<CartStore>()((set) => ...)` has two pairs of parentheses. It looks strange, but TypeScript needs it, so that later additions such as `persist` get the correct types.
3. `set` receives the changes. It **merges** them into the old state: `set({ items: [] })` keeps the functions.
4. If the new value depends on the old one, give `set` a function, like with `useState`.
5. The result is a **hook**, so its name starts with `use`.

There is no Immer here, so you must create new arrays and objects yourself.

```tsx
// src/ZustandShop.tsx
import { selectCount, useCartStore } from "./cartStore";

const products = [
  { id: 1, name: "Laptop", price: 900 },
  { id: 2, name: "Mouse", price: 20 },
  { id: 3, name: "Desk", price: 300 },
];

function Header() {
  const count = useCartStore(selectCount);
  return (
    <header className="row">
      <strong>My shop</strong>
      <span>🛒 {count}</span>
    </header>
  );
}

function ProductList() {
  const addProduct = useCartStore((state) => state.addProduct);
  return (
    <div>
      {products.map((product) => (
        <button key={product.id} onClick={() => addProduct(product)}>
          {product.name}, ${product.price}
        </button>
      ))}
    </div>
  );
}

function CartView() {
  const items = useCartStore((state) => state.items);
  const removeItem = useCartStore((state) => state.removeItem);
  const clear = useCartStore((state) => state.clear);

  if (items.length === 0) return <p>Your cart is empty.</p>;

  return (
    <div className="card">
      {items.map((item) => (
        <p key={item.id}>
          {item.quantity} × {item.name}{" "}
          <button onClick={() => removeItem(item.id)}>Remove {item.name}</button>
        </p>
      ))}
      <button onClick={clear}>Empty cart</button>
    </div>
  );
}

function ZustandShop() {
  return (
    <>
      <Header />
      <ProductList />
      <CartView />
    </>
  );
}

export default ZustandShop;
```

<LiveDemo name="l110-1/ZustandShop" />

It is the same app as in Lesson 107, with one file instead of three, and without a provider.

`ProductList` reads only the function `addProduct`. It never changes, so this component doesn't render when the cart changes.

## Always use a selector

**Original:**

```tsx
const { items } = useCartStore(); // ❌ renders after every change of the store
```

**Improved:**

```tsx
const items = useCartStore((state) => state.items);
```

**The difference:** without a selector, the component gets the complete state and renders after each change, also if `items` is the same. In a store with ten values, you lose the most important advantage.

## Outside of components

A store is also usable in normal files:

```ts
useCartStore.getState().clear();                       // call a function
const { items } = useCartStore.getState();             // read once
const stop = useCartStore.subscribe((state) => {       // watch
  console.log("Items:", state.items.length);
});
```

For example, the logout function can empty the cart without a component. In components, always use the hook. `getState()` reads only once, and the screen doesn't change later.

## Asynchronous functions

A function in the store may be `async`. There is nothing special to learn:

```ts
checkout: async () => {
  set({ status: "sending" });
  try {
    await sendOrder(get().items);
    set({ status: "done", items: [] });
  } catch {
    set({ status: "failed" });
  }
},
```

`get` is the second argument of the function in `create`: `(set, get) => ({ ... })`. It reads the **current** state, also after an `await`.

For data that you load from a server, TanStack Query is still the better tool. Zustand is for what remains.

## One store or many?

| | Redux | Zustand |
| --- | --- | --- |
| Number of stores | One | As many as you want |
| Recommendation | One slice per topic | One small store per topic |

`useCartStore`, `usePlayerStore` and `useEditorStore` are clearer than one large store. Combine topics only if they really need each other.

## Actions outside of the store

Some teams write the functions next to the store, and not into it:

```ts
export const useCounterStore = create<{ count: number }>()(() => ({ count: 0 }));

export const increment = () =>
  useCounterStore.setState((state) => ({ count: state.count + 1 }));
```

Then a component calls `increment()` without a hook. Both ways are fine. Choose one for your project.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| No selector | `useStore((state) => state.part)` |
| `create<Type>((set) => ...)` | Two pairs: `create<Type>()((set) => ...)` |
| `state.items.push(item)` | A new array |
| `set(state.count + 1)` | An object: `set({ count: ... })` |
| `getState()` while rendering | Use the hook |

## Exercises

**Exercise 1.** Write a store for a dialog: `isOpen`, `open()`, `close()`.

**Exercise 2.** This component never shows the new number. Why?

```tsx
function Counter() {
  const { count, increment } = useCounterStore.getState();
  return <button onClick={increment}>{count}</button>;
}
```

**Exercise 3.** Add `setQuantity(id, quantity)` to the cart. With a quantity of 0, the item is removed.

## Solutions

**Exercise 1.**

```ts
type DialogStore = { isOpen: boolean; open: () => void; close: () => void };

export const useDialogStore = create<DialogStore>()((set) => ({
  isOpen: false,
  open: () => set({ isOpen: true }),
  close: () => set({ isOpen: false }),
}));
```

If only one page uses this dialog, `useState` is enough.

**Exercise 2.** `getState()` only reads. It doesn't subscribe, so React doesn't know about changes. Use `useCounterStore((state) => state.count)`.

**Exercise 3.**

```ts
setQuantity: (id, quantity) =>
  set((state) => ({
    items: state.items
      .map((item) => (item.id === id ? { ...item, quantity } : item))
      .filter((item) => item.quantity > 0),
  })),
```
