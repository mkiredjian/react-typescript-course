# Lesson 126: Project 3, checkout and tests

Module 10, final project, part 4 of 4. You finish the shop: the order, all routes, and tests for the way of a customer.

<DemoFrame name="l126-1/ShopDemo" sizes minHeight="500" />

## Step 1: the order

```ts
// src/features/checkout/order.ts
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { request } from "../../lib/http";

export type Customer = {
  name: string;
  email: string;
  street: string;
  zip: string;
  city: string;
};

export type CustomerErrors = Partial<Record<keyof Customer, string>>;

export function validateCustomer(customer: Customer): CustomerErrors {
  const errors: CustomerErrors = {};
  if (customer.name === "") errors.name = "Please enter your name";
  if (!/^\S+@\S+\.\S+$/.test(customer.email)) {
    errors.email = "Please enter an email address like name@mail.com";
  }
  if (customer.street === "") errors.street = "Please enter your street";
  if (!/^[\dA-Z -]{3,10}$/i.test(customer.zip)) errors.zip = "Please check the postal code";
  if (customer.city === "") errors.city = "Please enter your city";
  return errors;
}

type OrderInput = {
  key: string;
  customer: Customer;
  items: { productId: number; quantity: number }[];
};

export type Order = { id: string; total: number };

export function useCreateOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ key, ...body }: OrderInput) =>
      request<Order>("/api/orders", {
        method: "POST",
        body,
        headers: { "Idempotency-Key": key },
      }),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
    },
  });
}
```

### What is an `Idempotency-Key`?

Imagine: the user clicks on "Order". The server receives the order, but the connection breaks **before the answer arrives**. The user sees an error and clicks again. Without protection, they have two tables and pay twice.

So the browser invents a random key **once per checkout** and sends it with each attempt. The server remembers it. If the same key arrives a second time, it returns the first order and doesn't create a new one. Payment services such as Stripe work like this.

A disabled button is not enough. It protects against a double click, but not against a broken connection.

`onSettled` marks all products as old, also after an error. After an order, the stock is different. And after "sold out", the user should see the current numbers.

Look at the braces: the promise is **not** returned here, different from Lesson 98. If it were, "Sending your order..." would stay until all products are loaded again. The customer should see the confirmation as soon as the order is accepted.

## Step 2: the form

```tsx
// src/features/checkout/CheckoutPage.tsx
import { useState } from "react";
import type { SubmitEvent } from "react";
import { Navigate, useNavigate } from "react-router";
import { ApiError } from "../../lib/http";
import { formatPrice } from "../../lib/money";
import Button from "../../ui/Button";
import TextField from "../../ui/TextField";
import { useCart } from "../cart/useCart";
import { useCartStore } from "../cart/cartStore";
import { useCreateOrder, validateCustomer } from "./order";
import type { Customer, CustomerErrors } from "./order";

function readCustomer(form: HTMLFormElement): Customer {
  const values = new FormData(form);
  const read = (name: keyof Customer) => String(values.get(name) ?? "").trim();
  return {
    name: read("name"),
    email: read("email"),
    street: read("street"),
    zip: read("zip"),
    city: read("city"),
  };
}

function CheckoutPage() {
  const navigate = useNavigate();
  const { lines, total, isEmpty, isPending } = useCart();
  const clearCart = useCartStore((state) => state.clear);
  const orderMutation = useCreateOrder();
  const [orderKey] = useState(() => crypto.randomUUID());
  const [localErrors, setLocalErrors] = useState<CustomerErrors>({});

  if (isEmpty && !orderMutation.isSuccess) return <Navigate to="/cart" replace />;
  if (isPending) return <p>Loading...</p>;

  const serverError = orderMutation.error;
  const errors: CustomerErrors = {
    ...(serverError instanceof ApiError && serverError.fieldErrors),
    ...localErrors,
  };

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const customer = readCustomer(form);
    const found = validateCustomer(customer);
    setLocalErrors(found);

    const firstError = Object.keys(found)[0];
    if (firstError) {
      form.querySelector<HTMLInputElement>(`[name="${firstError}"]`)?.focus();
      return;
    }

    orderMutation.mutate(
      {
        key: orderKey,
        customer,
        items: lines.map(({ product, quantity }) => ({ productId: product.id, quantity })),
      },
      {
        onSuccess: (order) => {
          navigate("/order-done", { replace: true, state: { order } });
          clearCart();
        },
      },
    );
  }

  return (
    <div className="grid gap-8 md:grid-cols-[1fr_16rem]">
      <title>Checkout | Home &amp; Desk</title>
      <form onSubmit={handleSubmit} noValidate>
        <h1 className="mb-4 text-2xl font-bold md:text-4xl">Checkout</h1>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Name"
            name="name"
            autoComplete="name"
            error={errors.name}
            className="sm:col-span-2"
          />
          <TextField
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            error={errors.email}
            className="sm:col-span-2"
          />
          <TextField
            label="Street and number"
            name="street"
            autoComplete="street-address"
            error={errors.street}
            className="sm:col-span-2"
          />
          <TextField
            label="Postal code"
            name="zip"
            autoComplete="postal-code"
            error={errors.zip}
          />
          <TextField
            label="City"
            name="city"
            autoComplete="address-level2"
            error={errors.city}
          />
        </div>
        {serverError && (
          <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-red-800">
            {serverError instanceof ApiError
              ? serverError.message
              : "No connection. You can safely try again, we will not order twice."}
          </p>
        )}
        <Button type="submit" disabled={orderMutation.isPending} className="mt-6 w-full">
          {orderMutation.isPending ? "Sending your order..." : `Order for ${formatPrice(total)}`}
        </Button>
      </form>

      <aside aria-labelledby="summary-title">
        <h2 id="summary-title" className="mb-2 font-semibold">
          Your order
        </h2>
        <ul className="text-sm">
          {lines.map(({ product, quantity, sum }) => (
            <li key={product.id} className="flex justify-between gap-2 py-1">
              <span>
                {quantity} × {product.name}
              </span>
              <span>{formatPrice(sum)}</span>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}

export default CheckoutPage;
```

**The details that make a good checkout:**

1. **The focus moves to the first error.** On a long form, the user doesn't have to search, and a screen reader reads the message.
2. **`autoComplete`** lets the browser fill in the whole address. This is the largest help for people on a phone.
3. **The button contains the amount.** Nobody is surprised.
4. **The input stays after each error.** The fields are uncontrolled, and nothing clears them.
5. Errors from the browser and from the server appear in the same place. Try an email that ends with `@example.org`.

### A tricky moment: the empty cart

An empty cart sends the user away from the checkout. That is correct. But after a successful order, we **clear** the cart, and then the same rule would send the user to `/cart` instead of the confirmation.

Two things prevent this:

- The condition `!orderMutation.isSuccess`.
- The callback is in `mutate(...)`, and not in `useMutation`. It runs when the mutation already has the state "success".

Such problems between two correct rules are typical for real projects. You find them only if you try the complete way, by hand or with a test.

### And the payment?

**Never build a form for credit card numbers yourself.** There are strict rules for it (PCI DSS). Services like Stripe or PayPal give you finished fields that send the number directly to them. Your server only learns: "paid".

## Step 3: the confirmation

```tsx
// src/features/checkout/OrderDonePage.tsx
import { Link, Navigate, useLocation } from "react-router";
import { formatPrice } from "../../lib/money";
import { buttonStyles } from "../../ui/buttonStyles";
import type { Order } from "./order";

function isOrder(value: unknown): value is Order {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "string" &&
    "total" in value &&
    typeof value.total === "number"
  );
}

function OrderDonePage() {
  const order: unknown = useLocation().state?.order;
  if (!isOrder(order)) return <Navigate to="/products" replace />;

  return (
    <div className="py-8 text-center">
      <title>Thank you! | Home &amp; Desk</title>
      <p aria-hidden="true" className="text-6xl">
        🎉
      </p>
      <h1 className="my-4 text-2xl font-bold md:text-4xl">Thank you for your order!</h1>
      <p>
        Your order number is <strong>{order.id}</strong>.
      </p>
      <p className="mb-6">Total: {formatPrice(order.total)}</p>
      <Link to="/products" className={buttonStyles("secondary")}>
        Continue shopping
      </Link>
    </div>
  );
}

export default OrderDonePage;
```

The total comes from the **server**, and not from our own calculation. If someone opens `/order-done` directly, there is no order, and they see the products.

## Step 4: layout and routes

```tsx
// src/app/Layout.tsx
import { Suspense, useEffect, useRef } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router";
import { selectCount, useCartStore } from "../features/cart/cartStore";

function Layout() {
  const count = useCartStore(selectCount);
  const { pathname } = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  const lastPath = useRef(pathname);

  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    window.scrollTo(0, 0);
    mainRef.current?.focus();
  }, [pathname]);

  return (
    <div className="mx-auto max-w-5xl">
      <header className="mb-6 flex items-center gap-6 border-b border-line pb-3">
        <Link to="/products" className="text-lg font-bold">
          Home &amp; Desk
        </Link>
        <nav aria-label="Main" className="ml-auto flex items-center gap-4">
          <NavLink to="/products" className="py-2 aria-[current=page]:font-bold">
            Products
          </NavLink>
          <NavLink to="/cart" className="py-2 aria-[current=page]:font-bold">
            Cart{" "}
            <span className="rounded-full bg-brand px-2 py-0.5 text-sm text-white">{count}</span>
          </NavLink>
        </nav>
      </header>
      <main ref={mainRef} tabIndex={-1} className="outline-none">
        <Suspense key={pathname} fallback={<p>Loading the page...</p>}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  );
}

export default Layout;
```

```tsx
// src/app/App.tsx
import { lazy } from "react";
import { Link, Navigate, Route, Routes } from "react-router";
import CartPage from "../features/cart/CartPage";
import ProductPage from "../features/products/ProductPage";
import ProductsPage from "../features/products/ProductsPage";
import Layout from "./Layout";

const CheckoutPage = lazy(() => import("../features/checkout/CheckoutPage"));
const OrderDonePage = lazy(() => import("../features/checkout/OrderDonePage"));

function NotFoundPage() {
  return (
    <p role="alert">
      This page doesn't exist.{" "}
      <Link to="/products" className="text-brand underline">
        See all products
      </Link>
    </p>
  );
}

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Navigate to="/products" replace />} />
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/products/:slug" element={<ProductPage />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/checkout" element={<CheckoutPage />} />
        <Route path="/order-done" element={<OrderDonePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}

export default App;
```

Most visitors only look around. So the checkout is loaded with `lazy`, only when somebody needs it. Focus, scrolling and the `key` of `Suspense` come from Lesson 90.

```tsx
// main.tsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter } from "react-router";
import App from "./app/App";
import "./index.css";

const queryClient = new QueryClient();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
```

The demo on this page keeps its address in memory and shows it in a line:

```tsx
// src/ShopDemo.tsx
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, useLocation } from "react-router";
import App from "./app/App";
import "./index.css";

const queryClient = new QueryClient();

function AddressLine() {
  const { pathname, search } = useLocation();
  return (
    <p className="mt-6 rounded bg-stone-200 p-2 font-mono text-sm break-all">
      {pathname + search}
    </p>
  );
}

function ShopDemo() {
  return (
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <App />
        <AddressLine />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

export default ShopDemo;
```

## Step 5: tests

Start with the pure functions. They are fast and exact:

```ts
// src/features/products/filters.test.ts
import { expect, it } from "vitest";
import { parseFilters, toSearchParams } from "./filters";

const parse = (address: string) => parseFilters(new URLSearchParams(address));

it("reads valid filters", () => {
  expect(parse("q=lamp&category=lamps&inStock=true&sort=rating&page=2")).toEqual({
    q: "lamp",
    category: "lamps",
    inStock: true,
    sort: "rating",
    page: 2,
  });
});

it("ignores nonsense in the address", () => {
  expect(parse("category=cars&sort=banana&page=-3")).toEqual(parse(""));
});

it("leaves out defaults and can be read again", () => {
  expect(toSearchParams(parse("")).toString()).toBe("");
  const address = "q=oak+table&category=desks&page=3";
  expect(toSearchParams(parse(address)).toString()).toBe(address);
});
```

Then the most important test of the project: a customer who buys something.

```tsx
// src/app/App.test.tsx
// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useCartStore } from "../features/cart/cartStore";
import App from "./App";

function openShop(address: string) {
  const view = render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={[address]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return { user: userEvent.setup(), ...view };
}

beforeEach(() => {
  vi.stubGlobal("scrollTo", () => {}); // jsdom can't scroll
  localStorage.clear();
  useCartStore.setState(useCartStore.getInitialState(), true);
});
afterEach(cleanup);

it("lets a customer find, collect and order a product", async () => {
  const { user } = openShop("/products");

  await user.type(await screen.findByLabelText("Search"), "reading");
  await screen.findByText("1 product");
  await user.click(screen.getByRole("link", { name: "Reading light" }));

  await user.selectOptions(await screen.findByLabelText("Quantity"), "2");
  await user.click(screen.getByRole("button", { name: "Add to cart" }));
  await user.click(screen.getByRole("link", { name: "Go to the cart" }));

  const row = await screen.findByRole("listitem");
  expect(within(row).getByText("€49.80")).toBeDefined();
  await user.click(screen.getByRole("link", { name: "Go to checkout" }));

  await user.click(await screen.findByRole("button", { name: "Order for €49.80" }));
  expect(screen.getByText("Please enter your name")).toBeDefined();
  expect(document.activeElement).toBe(screen.getByLabelText("Name"));

  await user.type(screen.getByLabelText("Name"), "Anna");
  await user.type(screen.getByLabelText("Email"), "anna@mail.com");
  await user.type(screen.getByLabelText("Street and number"), "Abovyan 1");
  await user.type(screen.getByLabelText("Postal code"), "0001");
  await user.type(screen.getByLabelText("City"), "Yerevan");
  await user.click(screen.getByRole("button", { name: "Order for €49.80" }));

  expect(await screen.findByText("Thank you for your order!")).toBeDefined();
  expect(useCartStore.getState().quantities).toEqual({});
});

it("empties the search field when all filters are removed", async () => {
  const { user } = openShop("/products?q=zzz");

  await user.click(await screen.findByRole("button", { name: "Remove all filters" }));
  await screen.findByText("14 products");

  expect((screen.getByLabelText("Search") as HTMLInputElement).value).toBe("");
});

it("shows an error of the server next to the field and keeps the cart", async () => {
  useCartStore.getState().add(1, 1);
  const { user } = openShop("/checkout");

  await user.type(await screen.findByLabelText("Name"), "Ben");
  await user.type(screen.getByLabelText("Email"), "ben@example.org");
  await user.type(screen.getByLabelText("Street and number"), "Main street 5");
  await user.type(screen.getByLabelText("Postal code"), "12345");
  await user.type(screen.getByLabelText("City"), "Berlin");
  await user.click(screen.getByRole("button", { name: /Order for/ }));

  expect(await screen.findByText("We can't deliver to this address")).toBeDefined();
  expect(useCartStore.getState().quantities).toEqual({ 1: 1 });
});

it("doesn't allow more than there is in stock", async () => {
  useCartStore.getState().add(7, 9);
  openShop("/cart");

  expect(await screen.findByText("Only 2 left")).toBeDefined();
  expect(screen.queryByRole("link", { name: "Go to checkout" })).toBeNull();
});

it.each(["/products", "/products/oak-table", "/cart", "/checkout"])(
  "has no problems that axe can find on %s",
  async (address) => {
    useCartStore.getState().add(2, 1);
    const { container } = openShop(address);
    await screen.findByRole("heading", { level: 1 });
    const { violations } = await axe.run(container, {
      rules: { "color-contrast": { enabled: false } },
    });

    expect(violations.map((violation) => violation.id)).toEqual([]);
  },
);
```

The first test is long, but it reads like a story. If it is green, the shop can earn money. If you have time for only one test in a project, write this one.

These tests use the practice server. With a real server, use MSW, as in Lesson 103.

## Step 6: check by hand

1. Put something into the cart, close the browser, and come back.
2. Go through the whole shop with the keyboard only.
3. Filter, open a product, and press Back. Are the filters still there?
4. Open `/checkout` with an empty cart.
5. Use the width of a phone.
6. `npm run build` and `npm run preview`. Is there a separate file for the checkout in `dist/assets`?

## Common bugs in this project

| Problem | Cause |
| --- | --- |
| An old price in the cart | The product was copied into the store |
| €0.30000000000000004 | Decimal numbers instead of cents |
| After the order, the user lands in the empty cart | See "A tricky moment" |
| Two orders | No idempotency key |
| The search field keeps its text after "Remove all filters" | It is uncontrolled and needs a new `key`, in the same transition as the address |
| The filter works, but the page is empty | The page number wasn't set back to 1 |

## Improvements

1. **Easy:** dark mode (Lesson 118).
2. **Easy:** free delivery from €100 (Lesson 125, exercise 1). Remember the server.
3. **Medium:** a wish list with a heart on each card.
4. **Medium:** show "You may also like" on the product page, with products of the same category.
5. **Medium:** load a product already when the mouse is over its card.
6. **Difficult:** a login with an order history (Lessons 100 and 101).
7. **Difficult:** write the server with Spring Boot. The table in Lesson 123 is your specification.

## What you have learned

- A large project starts with tables: requirements, data, addresses, API.
- Store ids, and calculate the rest. The cart is always correct, without any effect.
- Folders by feature keep related things together.
- The server decides about prices and stock. The browser only asks.
- One test for the complete way of a customer is worth more than ten small ones.

**Module 10 and Project 3 are complete.** In the checkout, you wrote the form by hand. In Module 11, you learn professional forms with React Hook Form and Zod, and this code becomes much shorter.
