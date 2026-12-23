# Lesson 108: Selectors and a good structure

Module 9, Chapter 2. The goal is to read data from the store without repeated code and without unnecessary renders.

## A small, clean state

The cart in Lesson 107 copied the name and price of each product. If the price changes, the cart shows the old one. With the rules from Lesson 105, we store only what is necessary:

```text
state
├── products   [ { id, name, price }, ... ]
├── cart       { quantities: { 1: 2, 3: 1 } }      only ids and numbers
└── coupon     { percent: 10 }
```

Everything else is calculated: the rows of the cart, the subtotal, the discount.

```ts
// src/shopSlices.ts
import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";

export type Product = { id: number; name: string; price: number };

const initialProducts: Product[] = [
  { id: 1, name: "Laptop", price: 900 },
  { id: 2, name: "Mouse", price: 20 },
  { id: 3, name: "Desk", price: 300 },
];

export const productsSlice = createSlice({
  name: "products",
  initialState: initialProducts,
  reducers: {
    priceRaised(state, action: PayloadAction<{ id: number; amount: number }>) {
      const product = state.find((item) => item.id === action.payload.id);
      if (product) product.price += action.payload.amount;
    },
  },
});

type CartState = { quantities: Record<number, number> };
const initialCart: CartState = { quantities: {} };

export const cartSlice = createSlice({
  name: "cart",
  initialState: initialCart,
  reducers: {
    productAdded(state, action: PayloadAction<number>) {
      state.quantities[action.payload] = (state.quantities[action.payload] ?? 0) + 1;
    },
    productRemoved(state, action: PayloadAction<number>) {
      delete state.quantities[action.payload];
    },
  },
});

export const couponSlice = createSlice({
  name: "coupon",
  initialState: { percent: 0 },
  reducers: {
    couponEntered(state, action: PayloadAction<number>) {
      state.percent = action.payload;
    },
  },
});

export const { priceRaised } = productsSlice.actions;
export const { productAdded, productRemoved } = cartSlice.actions;
export const { couponEntered } = couponSlice.actions;
```

`delete` is allowed here, because `state` is an Immer draft.

```ts
// src/store.ts
import { configureStore } from "@reduxjs/toolkit";
import { useDispatch, useSelector } from "react-redux";
import { cartSlice, couponSlice, productsSlice } from "./shopSlices";

export const store = configureStore({
  reducer: {
    products: productsSlice.reducer,
    cart: cartSlice.reducer,
    coupon: couponSlice.reducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
```

## Selectors are functions with a name

A selector doesn't have to be written inside the component. As a function, it can be used everywhere and tested:

```ts
// src/selectors.ts
import { createSelector } from "@reduxjs/toolkit";
import type { RootState } from "./store";

const selectProducts = (state: RootState) => state.products;
const selectQuantities = (state: RootState) => state.cart.quantities;
const selectPercent = (state: RootState) => state.coupon.percent;

export const selectCartRows = createSelector(
  [selectProducts, selectQuantities],
  (products, quantities) =>
    products
      .filter((product) => quantities[product.id] !== undefined)
      .map((product) => ({
        ...product,
        quantity: quantities[product.id],
        sum: product.price * quantities[product.id],
      })),
);

export const selectTotals = createSelector([selectCartRows, selectPercent], (rows, percent) => {
  const subtotal = rows.reduce((total, row) => total + row.sum, 0);
  const discount = (subtotal * percent) / 100;
  return { subtotal, discount, total: subtotal - discount };
});

export const selectCount = createSelector([selectQuantities], (quantities) =>
  Object.values(quantities).reduce((sum, quantity) => sum + quantity, 0),
);
```

### Why `createSelector`?

`filter` and `map` create a **new array** each time. Without `createSelector`, `useSelector` would get a new array after **every** action, also after actions that have nothing to do with the cart. Each time the component would render.

`createSelector` remembers its last result:

```text
1. run the input selectors:   products, quantities
2. are both the same as last time?
      yes → return the remembered result (the same array)
      no  → calculate again and remember
```

It is like `useMemo`, but outside of components, and shared by all of them.

| The selector returns | Use |
| --- | --- |
| A part of the state: `state.cart.quantities` | A normal function |
| A number, text or boolean | A normal function. `createSelector` only if the calculation is slow |
| A **new** array or object | `createSelector` |

During development, React Redux warns you if a selector returns different results for the same state: *Selector unknown returned a different result when called with the same parameters.*

## Together

```tsx
// src/SelectorDemo.tsx
import { Provider } from "react-redux";
import { selectCartRows, selectCount, selectTotals } from "./selectors";
import { couponEntered, priceRaised, productAdded, productRemoved } from "./shopSlices";
import { store, useAppDispatch, useAppSelector } from "./store";

function Products() {
  const products = useAppSelector((state) => state.products);
  const count = useAppSelector(selectCount);
  const dispatch = useAppDispatch();

  return (
    <>
      {products.map((product) => (
        <button key={product.id} onClick={() => dispatch(productAdded(product.id))}>
          {product.name} ${product.price}
        </button>
      ))}{" "}
      🛒 {count}
      <p>
        <button onClick={() => dispatch(priceRaised({ id: 1, amount: 100 }))}>
          Raise the price of the laptop
        </button>
      </p>
    </>
  );
}

function Cart() {
  const rows = useAppSelector(selectCartRows);
  const { subtotal, discount, total } = useAppSelector(selectTotals);
  const percent = useAppSelector((state) => state.coupon.percent);
  const dispatch = useAppDispatch();

  return (
    <div className="card">
      {rows.length === 0 && <p>Your cart is empty.</p>}
      {rows.map((row) => (
        <p key={row.id}>
          {row.quantity} × {row.name} = ${row.sum}{" "}
          <button onClick={() => dispatch(productRemoved(row.id))}>Remove {row.name}</button>
        </p>
      ))}
      <label>
        Coupon{" "}
        <select
          value={percent}
          onChange={(event) => dispatch(couponEntered(Number(event.target.value)))}
        >
          <option value={0}>none</option>
          <option value={10}>10 %</option>
          <option value={25}>25 %</option>
        </select>
      </label>
      <p>
        Subtotal ${subtotal}, discount ${discount}, <strong>total ${total}</strong>
      </p>
    </div>
  );
}

function SelectorDemo() {
  return (
    <Provider store={store}>
      <Products />
      <Cart />
    </Provider>
  );
}

export default SelectorDemo;
```

<LiveDemo name="l108-1/SelectorDemo" />

Add a laptop, then raise its price. The cart is correct immediately, because it contains no copy.

## Selectors with a parameter

```tsx
const selectQuantity = (state: RootState, productId: number) =>
  state.cart.quantities[productId] ?? 0;

const quantity = useAppSelector((state) => selectQuantity(state, product.id));
```

In a long list, give each row only its **id** and let the row read its own data. Then only the changed row renders.

## Files: by topic, not by type

```text
❌ by type                     ✅ by feature
src/                           src/
├── actions/                   ├── app/
│   └── cartActions.ts         │   ├── store.ts
├── reducers/                  │   └── hooks.ts
│   └── cartReducer.ts         └── features/
├── selectors/                     ├── cart/
│   └── cartSelectors.ts           │   ├── cartSlice.ts
└── components/                    │   ├── cartSelectors.ts
    └── Cart.tsx                   │   └── Cart.tsx
                                   └── products/
```

On the left, one change of the cart touches four folders. On the right, everything is together. It is like packages in Java: by feature is better than one package for all controllers. More about this in Module 14.

## Lists by id: `createEntityAdapter`

For normalized data (Lesson 105), RTK has finished functions:

```ts
// src/usersSlice.ts
import { createEntityAdapter, createSlice } from "@reduxjs/toolkit";

export type User = { id: string; name: string };

const usersAdapter = createEntityAdapter<User>({
  sortComparer: (a, b) => a.name.localeCompare(b.name),
});

export const usersSlice = createSlice({
  name: "users",
  initialState: usersAdapter.getInitialState(),
  reducers: {
    userAdded: usersAdapter.addOne,
    userChanged: usersAdapter.updateOne,
    userRemoved: usersAdapter.removeOne,
  },
});

export const usersSelectors = usersAdapter.getSelectors(
  (state: { users: ReturnType<typeof usersSlice.getInitialState> }) => state.users,
);
```

You get `selectAll`, `selectById` and `selectTotal` for free, and the list is always sorted.

## Test it

Reducers and selectors are pure functions, so the tests are short:

```ts
// src/shop.test.ts
import { expect, it } from "vitest";
import { selectCartRows, selectTotals } from "./selectors";
import { couponEntered, priceRaised, productAdded } from "./shopSlices";
import { store } from "./store";

it("calculates the cart with a coupon and a new price", () => {
  store.dispatch(productAdded(1));
  store.dispatch(productAdded(1));
  store.dispatch(couponEntered(10));
  store.dispatch(priceRaised({ id: 1, amount: 100 }));

  expect(selectTotals(store.getState())).toEqual({
    subtotal: 2000,
    discount: 200,
    total: 1800,
  });
});

it("remembers the rows when something else changes", () => {
  const before = selectCartRows(store.getState());
  store.dispatch(couponEntered(25));

  expect(selectCartRows(store.getState())).toBe(before);
});
```

The second test uses `toBe`, which compares with `Object.is`. It proves that the array is the same one.

Both tests share one store, so the second one continues with the data of the first. For larger projects, write a function `createAppStore()` and create a new store in each test.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `useAppSelector((state) => state.cart.items.filter(...))` | A new array each time. Use `createSelector` |
| `useAppSelector((state) => state)` | Choose only what you need |
| The total in the state | Calculate it |
| The input selector already creates a new array | Then nothing can be remembered. Input selectors only read |

## Exercises

**Exercise 1.** Write `selectExpensiveProducts`: all products with a price above 100.

**Exercise 2.** Why is this `createSelector` useless?

```ts
const selectNames = createSelector(
  [(state: RootState) => state.products.map((product) => product.name)],
  (names) => names.toSorted(),
);
```

**Exercise 3.** Write a selector that says if the product with a certain id is in the cart. Do you need `createSelector`?

## Solutions

**Exercise 1.**

```ts
export const selectExpensiveProducts = createSelector([selectProducts], (products) =>
  products.filter((product) => product.price > 100),
);
```

**Exercise 2.** The **input** selector uses `map`, so it returns a new array each time. The selector thinks that its input has changed and always calculates again. Use `(state) => state.products` as the input, and do everything else in the second function.

**Exercise 3.** No, because it returns a boolean:

```ts
const selectIsInCart = (state: RootState, id: number) =>
  state.cart.quantities[id] !== undefined;
```
