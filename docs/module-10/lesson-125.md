# Lesson 125: Project 3, product page and cart

Module 10, final project, part 3 of 4. You build the page of a product and the cart.

<DemoFrame name="l125-1/CartDemo" sizes />

Add the lamp twice, go to the cart, and change the quantity.

## Step 1: the store

```ts
// src/features/cart/cartStore.ts
import { create } from "zustand";
import { persist } from "zustand/middleware";

export const MAX_QUANTITY = 10;

type Quantities = Record<number, number>;

type CartStore = {
  quantities: Quantities;
  add: (productId: number, quantity: number) => void;
  setQuantity: (productId: number, quantity: number) => void;
  remove: (productId: number) => void;
  clear: () => void;
};

const limit = (quantity: number) => Math.min(MAX_QUANTITY, Math.max(1, quantity));

function readQuantities(saved: unknown): Quantities {
  if (typeof saved !== "object" || saved === null || !("quantities" in saved)) return {};
  const entries = Object.entries(saved.quantities ?? {}).filter(
    (entry): entry is [string, number] =>
      Number.isInteger(Number(entry[0])) && Number.isInteger(entry[1]) && Number(entry[1]) > 0,
  );
  return Object.fromEntries(entries.map(([id, quantity]) => [id, limit(quantity)]));
}

export const useCartStore = create<CartStore>()(
  persist(
    (set) => ({
      quantities: {},

      add: (productId, quantity) =>
        set(({ quantities }) => ({
          quantities: {
            ...quantities,
            [productId]: limit((quantities[productId] ?? 0) + quantity),
          },
        })),

      setQuantity: (productId, quantity) =>
        set(({ quantities }) => ({
          quantities: { ...quantities, [productId]: limit(quantity) },
        })),

      remove: (productId) =>
        set(({ quantities }) => {
          const { [productId]: _removed, ...rest } = quantities;
          return { quantities: rest };
        }),

      clear: () => set({ quantities: {} }),
    }),
    {
      name: "shop:cart",
      partialize: ({ quantities }) => ({ quantities }),
      merge: (saved, current) => ({ ...current, quantities: readQuantities(saved) }),
    },
  ),
);

export const selectCount = ({ quantities }: CartStore) =>
  Object.values(quantities).reduce((sum, quantity) => sum + quantity, 0);
```

- The store knows only ids and quantities, as planned.
- `limit` is used in every place where a quantity is written. So the rule "1 to 10" can't be forgotten.
- `const { [productId]: _removed, ...rest } = quantities` is the immutable way to remove a property: take it out, and keep the rest (Lesson 21).
- `readQuantities` checks the saved data (Lesson 111).

## Step 2: cart and products together

The page needs names and prices, and they are in the cache of TanStack Query. One hook connects both worlds:

```ts
// src/features/cart/useCart.ts
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { productsByIdsQuery } from "../products/queries";
import { useCartStore } from "./cartStore";

export function useCart() {
  const quantities = useCartStore((state) => state.quantities);
  const ids = Object.keys(quantities).map(Number);
  const { data: products, isPending, refetch } = useQuery({
    ...productsByIdsQuery(ids),
    placeholderData: keepPreviousData,
  });

  const lines = (products ?? [])
    .filter((product) => quantities[product.id] !== undefined)
    .map((product) => {
      const quantity = quantities[product.id];
      return {
        product,
        quantity,
        sum: product.priceInCents * quantity,
        isAvailable: product.stock >= quantity,
      };
    });

  return {
    lines,
    total: lines.reduce((sum, line) => sum + line.sum, 0),
    isEmpty: ids.length === 0,
    isPending,
    hasError: !isPending && !products,
    canOrder: lines.length > 0 && lines.every((line) => line.isAvailable),
    refetch,
  };
}
```

This is the heart of the project. Notice what is **not** here: no `useState` and no `useEffect`. Everything is calculated from two sources. If the price changes on the server, the total is correct after the next check.

`isAvailable` handles a real situation: yesterday there were five chairs, and today there is only one.

## Step 3: the product page

```tsx
// src/features/products/ProductPage.tsx
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router";
import { ApiError } from "../../lib/http";
import { formatPrice } from "../../lib/money";
import Button from "../../ui/Button";
import { MAX_QUANTITY, useCartStore } from "../cart/cartStore";
import ProductPicture from "./ProductPicture";
import { productQuery } from "./queries";
import type { Product } from "./types";

function AddToCart({ product }: { product: Product }) {
  const [quantity, setQuantity] = useState(1);
  const inCart = useCartStore((state) => state.quantities[product.id] ?? 0);
  const add = useCartStore((state) => state.add);
  const free = Math.min(product.stock, MAX_QUANTITY) - inCart;

  if (product.stock === 0) return <p className="font-semibold text-red-700">Sold out</p>;

  return (
    <>
      {free > 0 ? (
        <div className="flex items-end gap-3">
          <label className="font-medium">
            Quantity
            <select
              value={Math.min(quantity, free)}
              onChange={(event) => setQuantity(Number(event.target.value))}
              className="mt-1 block h-11 rounded-lg border border-stone-500 bg-white px-3"
            >
              {Array.from({ length: free }, (_, index) => (
                <option key={index}>{index + 1}</option>
              ))}
            </select>
          </label>
          <Button
            onClick={() => {
              add(product.id, Math.min(quantity, free));
              setQuantity(1);
            }}
          >
            Add to cart
          </Button>
        </div>
      ) : (
        <p>You already have the maximum in your cart.</p>
      )}
      <p role="status" className="mt-3">
        {inCart > 0 && (
          <>
            ✓ {inCart} in your cart.{" "}
            <Link to="/cart" className="text-brand underline">
              Go to the cart
            </Link>
          </>
        )}
      </p>
    </>
  );
}

function ProductPage() {
  const { slug = "" } = useParams();
  const { data: product, isPending, error, refetch } = useQuery(productQuery(slug));

  if (isPending) return <p>Loading the product...</p>;

  if (!product) {
    const isMissing = error instanceof ApiError && error.status === 404;
    return (
      <div role="alert">
        <p className="mb-2">
          {isMissing ? "This product doesn't exist." : "The product could not be loaded."}
        </p>
        {isMissing ? (
          <Link to="/products" className="text-brand underline">
            See all products
          </Link>
        ) : (
          <Button onClick={() => refetch()}>Try again</Button>
        )}
      </div>
    );
  }

  return (
    <article className="grid gap-6 md:grid-cols-2">
      <title>{`${product.name} | Home & Desk`}</title>
      <ProductPicture product={product} className="min-h-56 rounded-2xl text-9xl" />
      <div>
        <h1 className="text-2xl font-bold md:text-4xl">{product.name}</h1>
        <p className="mt-1 text-ink-soft">Rating: {product.rating} of 5</p>
        <p className="my-4 text-2xl font-semibold">{formatPrice(product.priceInCents)}</p>
        <p className="mb-6">{product.description}</p>
        <AddToCart key={product.id} product={product} />
      </div>
    </article>
  );
}

export default ProductPage;
```

- `free` is the number that can still be added: not more than the stock, not more than 10, minus what is already in the cart.
- The button has a clear answer: "✓ 2 in your cart". Without it, users click again and again.
- `key={product.id}` resets the quantity when another product is opened (Lesson 86).

## Step 4: the cart page

```tsx
// src/features/cart/CartPage.tsx
import { Link } from "react-router";
import { formatPrice } from "../../lib/money";
import Button from "../../ui/Button";
import { buttonStyles } from "../../ui/buttonStyles";
import ProductPicture from "../products/ProductPicture";
import { MAX_QUANTITY, useCartStore } from "./cartStore";
import { useCart } from "./useCart";

function CartPage() {
  const { lines, total, isEmpty, isPending, hasError, canOrder, refetch } = useCart();
  const setQuantity = useCartStore((state) => state.setQuantity);
  const remove = useCartStore((state) => state.remove);

  return (
    <>
      <title>Cart | Home &amp; Desk</title>
      <h1 className="mb-4 text-2xl font-bold md:text-4xl">Your cart</h1>

      {isEmpty && (
        <p>
          Your cart is empty.{" "}
          <Link to="/products" className="text-brand underline">
            Find something nice
          </Link>
        </p>
      )}
      {!isEmpty && isPending && <p>Loading your cart...</p>}
      {hasError && (
        <div role="alert">
          <p className="mb-2">Your cart could not be loaded. Nothing is lost.</p>
          <Button onClick={() => refetch()}>Try again</Button>
        </div>
      )}

      {lines.length > 0 && (
        <>
          <ul className="divide-y divide-line border-y border-line">
            {lines.map(({ product, quantity, sum, isAvailable }) => (
              <li key={product.id} className="flex flex-wrap items-center gap-4 py-4">
                <ProductPicture product={product} className="size-16 rounded-lg text-3xl" />
                <div className="min-w-0 flex-1 basis-40">
                  <Link to={`/products/${product.slug}`} className="font-semibold underline">
                    {product.name}
                  </Link>
                  <p className="text-sm text-ink-soft">
                    {formatPrice(product.priceInCents)} each
                  </p>
                  {!isAvailable && (
                    <p className="text-sm text-red-700">Only {product.stock} left</p>
                  )}
                </div>
                <select
                  aria-label={`Quantity of ${product.name}`}
                  value={quantity}
                  onChange={(event) => setQuantity(product.id, Number(event.target.value))}
                  className="h-11 rounded-lg border border-stone-500 bg-white px-2"
                >
                  {Array.from({ length: MAX_QUANTITY }, (_, index) => (
                    <option key={index}>{index + 1}</option>
                  ))}
                </select>
                <strong className="ml-auto w-24 text-right">{formatPrice(sum)}</strong>
                <Button
                  variant="secondary"
                  aria-label={`Remove ${product.name}`}
                  onClick={() => remove(product.id)}
                >
                  ✕
                </Button>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap items-center justify-end gap-4">
            <p className="text-lg">
              Total: <strong>{formatPrice(total)}</strong>
            </p>
            {canOrder ? (
              <Link to="/checkout" className={buttonStyles()}>
                Go to checkout
              </Link>
            ) : (
              <p className="text-red-700">Please change the quantity first.</p>
            )}
          </div>
        </>
      )}
    </>
  );
}

export default CartPage;
```

The cart shows the maximum of 10 in the list, also if fewer are in stock. Then the message "Only 5 left" explains the problem. This is friendlier than changing the quantity silently.

## Step 5: see it

```tsx
// src/CartDemo.tsx
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, NavLink, Route, Routes } from "react-router";
import CartPage from "./features/cart/CartPage";
import { selectCount, useCartStore } from "./features/cart/cartStore";
import ProductPage from "./features/products/ProductPage";
import "./index.css";

const queryClient = new QueryClient();

function Menu() {
  const count = useCartStore(selectCount);
  return (
    <nav className="mb-6 flex gap-4 border-b border-line pb-3">
      <NavLink to="/products/oak-desk-lamp">Desk lamp</NavLink>
      <NavLink to="/products/oak-table">Oak table</NavLink>
      <NavLink to="/products/nothing">Wrong address</NavLink>
      <NavLink to="/cart" className="ml-auto font-semibold">
        Cart ({count})
      </NavLink>
    </nav>
  );
}

function CartDemo() {
  return (
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={["/products/oak-desk-lamp"]}>
        <Menu />
        <Routes>
          <Route path="/products/:slug" element={<ProductPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="*" element={<p>This page comes in Lesson 126.</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

export default CartDemo;
```

## Exercises

**Exercise 1.** From an order value of €100, the delivery is free. Below it, it costs €4.90. Where do you add this, and does it need state?

**Exercise 2.** What happens in `useCart` if a product in the cart was deleted from the shop?

**Exercise 3.** The user has the shop open in two tabs and adds something in the first one. Does the second tab notice? How could it?

## Solutions

**Exercise 1.** In `useCart`, and no state is needed:

```ts
const subtotal = lines.reduce((sum, line) => sum + line.sum, 0);
const delivery = subtotal === 0 || subtotal >= 10_000 ? 0 : 490;
const total = subtotal + delivery;
```

The server must use the same rule, because it calculates the final amount.

**Exercise 2.** The server doesn't return it, so it is missing in `lines`. The page doesn't crash. But the id is still in the store, so the number in the header is too high. A good solution is a hint "One product is no longer available" and a button that removes it.

**Exercise 3.** No, each tab has its own store. The browser sends the event `storage` to the **other** tabs:

```ts
window.addEventListener("storage", (event) => {
  if (event.key === "shop:cart") useCartStore.persist.rehydrate();
});
```
