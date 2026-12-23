# Lesson 109: Requests and side effects in Redux

Module 9, Chapter 2. The goal is to know the three official ways to work with servers in Redux, and to choose the right one.

## The problem

A reducer is pure: no requests, no timers, no `localStorage`. So where does a request go?

```text
component ──► thunk (request) ──► action "pending" ──► reducer
                     │
                     ├─ worked ──► action "fulfilled" ──► reducer
                     └─ failed ──► action "rejected" ──► reducer
```

A **thunk** is a function that you can `dispatch`. It may do everything that a reducer may not, and it sends normal actions with the results.

| Way | For |
| --- | --- |
| RTK Query | Loading and changing server data. **The first choice** |
| `createAsyncThunk` | A process with several steps, for example a checkout |
| Listener middleware | "Always when this happens, also do that" |

## `createAsyncThunk`

```ts
// src/productsSlice.ts
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { fetch } from "./server"; // remove this line to use the real fetch

export type Product = { id: number; name: string; price: number };

type ProductsState =
  | { status: "idle" | "loading"; items: Product[] }
  | { status: "ready"; items: Product[] }
  | { status: "failed"; items: Product[]; message: string };

export const loadProducts = createAsyncThunk("products/load", async (_, { signal }) => {
  const response = await fetch("/api/products", { signal });
  if (!response.ok) throw new Error(`The server answered with ${response.status}`);
  return (await response.json()) as Product[];
});

const initialState = { status: "idle", items: [] } as ProductsState;

const productsSlice = createSlice({
  name: "products",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(loadProducts.pending, (state) => ({ status: "loading", items: state.items }))
      .addCase(loadProducts.fulfilled, (_, action) => ({
        status: "ready",
        items: action.payload,
      }))
      .addCase(loadProducts.rejected, (state, action) => ({
        status: "failed",
        items: state.items,
        message: action.error.message ?? "Something went wrong",
      }));
  },
});

export default productsSlice.reducer;
```

**Line by line:**

1. `createAsyncThunk` gets a name and an async function. The function returns the data or throws an error.
2. It creates **three actions**: `pending`, `fulfilled` and `rejected`.
3. They don't come from this slice, so they are handled in `extraReducers`.
4. The reducers here **return** a new state and don't change the draft. With a discriminated union, this is clearer.

```tsx
// src/ThunkDemo.tsx
import { configureStore } from "@reduxjs/toolkit";
import { Provider, useDispatch, useSelector } from "react-redux";
import NetworkLog from "./NetworkLog";
import productsReducer, { loadProducts } from "./productsSlice";

const store = configureStore({ reducer: { products: productsReducer } });
const useAppDispatch = useDispatch.withTypes<typeof store.dispatch>();
const useAppSelector = useSelector.withTypes<ReturnType<typeof store.getState>>();

function Products() {
  const products = useAppSelector((state) => state.products);
  const dispatch = useAppDispatch();

  return (
    <>
      <button
        disabled={products.status === "loading"}
        onClick={() => dispatch(loadProducts())}
      >
        {products.status === "loading" ? "Loading..." : "Load products"}
      </button>
      {products.status === "failed" && <p role="alert">{products.message}</p>}
      <ul>
        {products.items.map((product) => (
          <li key={product.id}>{product.name}</li>
        ))}
      </ul>
    </>
  );
}

function ThunkDemo() {
  return (
    <Provider store={store}>
      <Products />
      <NetworkLog />
    </Provider>
  );
}

export default ThunkDemo;
```

<LiveDemo name="l109-1/ThunkDemo" />

Load the products, then check "No connection" and load again. The old products stay, and an error appears.

This works. But compare it with TanStack Query (Lesson 96): there is no cache, no refresh after some time, no shared requests, and you wrote three reducers for **one** list. With ten lists, you write thirty.

## RTK Query

RTK Query is part of Redux Toolkit and does the same job as TanStack Query:

```ts
// src/shopApi.ts
import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { fetch } from "./server";

export type Product = { id: number; name: string; price: number };

export const shopApi = createApi({
  reducerPath: "shopApi",
  baseQuery: fetchBaseQuery({
    baseUrl: "/api",
    fetchFn: fetch, // only for the demo: use the practice server
  }),
  tagTypes: ["Product"],
  endpoints: (build) => ({
    getProducts: build.query<Product[], void>({
      query: () => "/products",
      providesTags: ["Product"],
    }),
    createProduct: build.mutation<Product, Omit<Product, "id">>({
      query: (product) => ({ url: "/products", method: "POST", body: product }),
      invalidatesTags: ["Product"],
    }),
    deleteProduct: build.mutation<void, number>({
      query: (id) => ({ url: `/products/${id}`, method: "DELETE" }),
      invalidatesTags: ["Product"],
    }),
  }),
});

export const { useGetProductsQuery, useCreateProductMutation, useDeleteProductMutation } =
  shopApi;
```

- You describe all requests in **one** place, and RTK Query creates a hook for each one. The names come from the endpoints.
- In `build.query<Product[], void>`, the first type is the answer, and the second is the argument. `void` means "no argument".
- **Tags** replace query keys: the list *provides* the tag `Product`, and a change *invalidates* it. Then the list is loaded again.

```tsx
// src/RtkQueryDemo.tsx
import { configureStore } from "@reduxjs/toolkit";
import { Provider } from "react-redux";
import NetworkLog from "./NetworkLog";
import {
  shopApi,
  useCreateProductMutation,
  useDeleteProductMutation,
  useGetProductsQuery,
} from "./shopApi";

const store = configureStore({
  reducer: { [shopApi.reducerPath]: shopApi.reducer },
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(shopApi.middleware),
});

function Products() {
  const { data: products, isLoading, isError } = useGetProductsQuery();
  const [createProduct, { isLoading: isCreating, isError: hasFailed }] =
    useCreateProductMutation();
  const [deleteProduct] = useDeleteProductMutation();

  if (isLoading) return <p>Loading...</p>;
  if (isError) return <p role="alert">The products could not be loaded.</p>;

  return (
    <>
      <ul>
        {products?.map((product) => (
          <li key={product.id}>
            {product.name}{" "}
            <button onClick={() => deleteProduct(product.id)}>Delete {product.name}</button>
          </li>
        ))}
      </ul>
      <button
        disabled={isCreating}
        onClick={() => createProduct({ name: "Lamp", price: 40 })}
      >
        {isCreating ? "Saving..." : "Add a lamp"}
      </button>
      {hasFailed && <p role="alert">The lamp could not be added. Does it exist already?</p>}
    </>
  );
}

function RtkQueryDemo() {
  return (
    <Provider store={store}>
      <Products />
      <NetworkLog />
    </Provider>
  );
}

export default RtkQueryDemo;
```

<LiveDemo name="l109-2/RtkQueryDemo" />

Add a lamp: after the `POST`, the list is loaded again automatically. Add it a second time: the server refuses, because the name exists.

**Don't forget the middleware.** Without it, RTK Query stops your app during development with the error `Middleware for RTK-Query API at reducerPath "shopApi" has not been added to the store`.

### RTK Query or TanStack Query?

| | RTK Query | TanStack Query |
| --- | --- | --- |
| Needs Redux | Yes | No |
| Requests are defined | In one central file | Where you want |
| Refresh after a change | Tags | Query keys |
| Hooks | Generated | You write them |
| Choose it if | Your app already uses Redux | In all other cases |

There is almost never a reason to use both in the same app.

## Listener middleware

Sometimes something should happen after an action, for example saving the cart in the browser:

```ts
// src/listeners.ts
import { createListenerMiddleware, isAnyOf } from "@reduxjs/toolkit";
import { cartCleared, itemRemoved, productAdded } from "./cartSlice";

type StateWithCart = { cart: { items: unknown[] } };

export const listenerMiddleware = createListenerMiddleware<StateWithCart>();

listenerMiddleware.startListening({
  matcher: isAnyOf(productAdded, itemRemoved, cartCleared),
  effect: async (_action, { cancelActiveListeners, delay, getState }) => {
    cancelActiveListeners();
    await delay(500);
    localStorage.setItem("cart", JSON.stringify(getState().cart.items));
  },
});
```

```ts
// src/cartSlice.ts
import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";

type Item = { id: number; name: string };

const cartSlice = createSlice({
  name: "cart",
  initialState: { items: [] as Item[] },
  reducers: {
    productAdded(state, action: PayloadAction<Item>) {
      state.items.push(action.payload);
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

`cancelActiveListeners` and `delay` together are a debounce: if the user adds five products quickly, the cart is saved only once.

Add it to the store with `middleware: (getDefault) => getDefault().prepend(listenerMiddleware.middleware)`.

A **middleware** stands between `dispatch` and the reducers and sees every action. The idea is the same as a filter for HTTP requests.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| A request inside a reducer | A thunk, or RTK Query |
| Server data with `createAsyncThunk` in a new app | RTK Query or TanStack Query |
| `reducers` for the actions of a thunk | `extraReducers` |
| The middleware of RTK Query is missing | `.concat(shopApi.middleware)` |
| Several `createApi` for the same server | One `createApi` for each server, so that tags work |

## Exercises

**Exercise 1.** Which way do you choose? (a) A list of orders from the server. (b) After each login, load the settings and show a greeting. (c) Pay: reserve the products, start the payment, empty the cart.

**Exercise 2.** Add an endpoint `getProduct` to `shopApi`. The argument is the id.

**Exercise 3.** After `deleteProduct`, the list isn't updated. Name two possible reasons.

## Solutions

**Exercise 1.** (a) RTK Query. (b) A listener for the login action. (c) A thunk, because the steps depend on each other.

**Exercise 2.**

```ts
getProduct: build.query<Product, number>({
  query: (id) => `/products/${id}`,
  providesTags: ["Product"],
}),
```

The hook is called `useGetProductQuery(5)`.

**Exercise 3.** `invalidatesTags` is missing in the mutation, or `providesTags` is missing in the query. A missing middleware is a third reason.

## Chapter 2 review

**Key takeaways**

- Actions describe what happened, and reducers contain the rules.
- In `createSlice` you may write code that looks like a mutation, thanks to Immer.
- Selectors calculate everything that isn't stored. `createSelector` remembers new arrays and objects.
- For server data in Redux, use RTK Query.

**Terminology**

| Term | Meaning |
| --- | --- |
| Slice | One topic of the store with its reducers and actions |
| Payload | The data inside an action |
| Immer | The library that turns changes of a draft into a new object |
| Thunk | A function that can be dispatched and may contain requests |
| Middleware | Code between `dispatch` and the reducers |
| Tag | A label for cached data in RTK Query |

**Knowledge assessment**

1. What does `productAdded(laptop)` do without `dispatch`?
2. Why is `state.items.push(item)` allowed in a slice?
3. When do you need `createSelector`?
4. Your app uses Redux and needs data from a server. What do you use?

::: details Show the answers
1. It creates an action object. Nothing changes in the store.
2. `state` is a draft from Immer. The real state isn't changed.
3. When the selector returns a new array or object.
4. RTK Query.
:::
