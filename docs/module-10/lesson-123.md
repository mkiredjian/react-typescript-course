# Lesson 123: Project 3, an online shop: plan and foundation

Module 10, final project, part 1 of 4. You build a complete shop with a catalog, filters, a cart and a checkout.

<DemoFrame name="l126-1/ShopDemo" sizes minHeight="500" reuse />

This is the finished app. Search and filter, put something into the cart, and order it. The line at the bottom shows the address.

| Part | Content |
| --- | --- |
| **Lesson 123** | Requirements, architecture, data, the server, basic components |
| Lesson 124 | Catalog with search, filters, sorting and pages |
| Lesson 125 | Product page and cart |
| Lesson 126 | Checkout, tests, improvements |

This project uses almost everything so far: routing (Module 7), requests (Module 8), state (Module 9) and styling (Module 10). Take your time. One part per day is a good speed.

## 1. Requirements

**Catalog**

- Show products with name, price, rating and category, six per page.
- Search by name, filter by category and "in stock", sort by price or rating.
- The filters are in the address.

**Product and cart**

- Each product has its own page.
- Add products to the cart, change the quantity, remove them.
- The cart survives a reload.

**Checkout**

- A form for name, email and address, with clear errors.
- The order is sent to the server. After it, the user sees an order number.

**Everywhere**

- Loading, empty, error and "not found".
- Works on a phone and with the keyboard.

**Not part of it:** a login, real payment, and an admin area. Writing down what you do **not** build is as important as the rest.

## 2. Architecture

### Where does each piece of data live?

This is the table from Lesson 105, now for a real project:

| Data | Place | Why |
| --- | --- | --- |
| Products | TanStack Query | They belong to the server |
| Search, filters, page | Address | Shareable, and Back works |
| Cart: **only ids and quantities** | Zustand, saved in the browser | Needed by several pages, changes often |
| Names and prices in the cart | TanStack Query | The price could change overnight |
| Total | Calculated | It follows from the rest |
| Text in the checkout form | The form | Nobody else needs it |

The third and fourth rows are the most important decision of the project. If the cart stored the price, a user could come back after a month and see an old price.

### Addresses

| Address | Page |
| --- | --- |
| `/` | Redirect to `/products` |
| `/products?category=lamps&sort=price-asc&page=2` | Catalog |
| `/products/:slug` | One product |
| `/cart` | Cart |
| `/checkout` | Order form |
| `/order-done` | Confirmation |

### API

| Request | Answer |
| --- | --- |
| `GET /api/products?q=&category=&inStock=&sort=&page=` | `{ items, total, page, pageCount }` |
| `GET /api/products/:slug` | One product, or 404 |
| `GET /api/products/by-ids?ids=1,2` | The products of the cart |
| `POST /api/orders` | 201 with `{ id, total }`, 422 for wrong data, 409 if something is sold out |

## 3. Folder structure

For the first time, one folder isn't enough. We sort the files **by feature** (Lesson 108):

```text
src/
├── main.tsx
├── index.css
├── app/
│   ├── App.tsx               all routes
│   └── Layout.tsx            header, footer
├── features/
│   ├── products/
│   │   ├── types.ts
│   │   ├── queries.ts        requests and cache
│   │   ├── filters.ts        address ◄─► filters
│   │   ├── FilterPanel.tsx
│   │   ├── ProductCard.tsx
│   │   ├── ProductPicture.tsx
│   │   ├── ProductsPage.tsx
│   │   └── ProductPage.tsx
│   ├── cart/
│   │   ├── cartStore.ts
│   │   ├── useCart.ts        cart + products = rows and total
│   │   └── CartPage.tsx
│   └── checkout/
│       ├── order.ts          types, check, request
│       ├── CheckoutPage.tsx
│       └── OrderDonePage.tsx
├── lib/                      knows nothing about the shop
│   ├── http.ts
│   ├── money.ts
│   ├── cn.ts
│   └── server.ts             the practice server
└── ui/                       small components without shop knowledge
    ├── Button.tsx
    └── TextField.tsx
```

**A rule for the imports:** `features` may use `ui` and `lib`, but never the other way round. If `Button` had to know what a cart is, something would be wrong.

## 4. Setup

```powershell
npm create vite@latest shop -- --template react-ts
cd shop
npm install react-router @tanstack/react-query zustand clsx tailwind-merge
npm install tailwindcss @tailwindcss/vite
npm install --save-dev vitest jsdom axe-core @testing-library/react @testing-library/user-event
```

Add Tailwind to `vite.config.ts`, as in Lesson 117.

```css
/* src/index.css */
@import "tailwindcss";

@theme {
  --color-brand: #0f766e;
  --color-brand-strong: #115e59;
  --color-page: #fafaf9;
  --color-ink: #1c1917;
  --color-ink-soft: #57534e;
  --color-line: #d6d3d1;
}

@layer base {
  body {
    background: var(--color-page);
    color: var(--color-ink);
  }

  :focus-visible {
    outline: 3px solid var(--color-brand);
    outline-offset: 2px;
  }
}
```

## 5. The foundation

### Money

```ts
// src/lib/money.ts
const euro = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" });

/** All amounts in this app are whole cents. */
export function formatPrice(cents: number): string {
  return euro.format(cents / 100);
}
```

**Never calculate money with decimal numbers.** In JavaScript, `0.1 + 0.2` is `0.30000000000000004`, exactly like `double` in Java. So we use whole **cents** everywhere: `4990` instead of `49.90`. Only for the screen, `formatPrice` makes "€49.90" from it. In Java you would use `BigDecimal`, or also cents.

### Types

```ts
// src/features/products/types.ts
export const categories = ["lamps", "desks", "chairs", "storage"] as const;
export type Category = (typeof categories)[number];

export const categoryNames: Record<Category, string> = {
  lamps: "Lamps",
  desks: "Desks",
  chairs: "Chairs",
  storage: "Storage",
};

export type Product = {
  id: number;
  slug: string;
  name: string;
  category: Category;
  priceInCents: number;
  rating: number;
  stock: number;
  icon: string;
  description: string;
};

export type ProductPage = {
  items: Product[];
  total: number;
  page: number;
  pageCount: number;
};
```

The name `priceInCents` contains the unit. So nobody writes `price: 49.9` by mistake.

`Record<Category, string>` forces you to give a name to **each** category. If you add `"rugs"` to the list, TypeScript shows you every place that is not complete.

### Requests

```ts
// src/lib/http.ts
import { fetch } from "./server"; // remove this line to use a real server

export class ApiError extends Error {
  readonly status: number;
  readonly fieldErrors: Record<string, string>;

  constructor(status: number, message: string, fieldErrors: Record<string, string> = {}) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

type Options = {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
  signal?: AbortSignal;
};

export async function request<T>(url: string, options: Options = {}): Promise<T> {
  const { method = "GET", body, headers, signal } = options;
  const response = await fetch(url, {
    method,
    signal,
    headers: { ...(body !== undefined && { "Content-Type": "application/json" }), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (!response.ok) {
    const problem = await response.json().catch(() => ({}));
    throw new ApiError(response.status, problem.message ?? "Request failed", problem.errors);
  }
  return response.json();
}
```

This is `http.ts` from Module 8, with one new option for headers.

### The practice server

As in Module 8, a small file plays the server. In a real project it doesn't exist, and `fetch` talks to Spring Boot, for example.

::: details Show src/lib/server.ts
```ts
// src/lib/server.ts
import type { Category, Product } from "../features/products/types";

type Row = [string, Category, number, number, number, string, string];

const rows: Row[] = [
  ["Oak desk lamp", "lamps", 4990, 4.6, 12, "💡", "Warm light and a foot made of oak."],
  ["Floor lamp Arc", "lamps", 12900, 4.2, 4, "🛋️", "A large arc over your sofa."],
  ["Reading light", "lamps", 2490, 4.8, 30, "📖", "Clip it to your book or your bed."],
  ["Paper lantern", "lamps", 1990, 3.9, 0, "🏮", "Light as a feather, soft as the moon."],
  ["Standing desk", "desks", 44900, 4.7, 5, "🧍", "Sit or stand, with one button."],
  ["Small writing desk", "desks", 15900, 4.1, 8, "✍️", "Fits into every corner."],
  ["Oak table", "desks", 62900, 4.9, 2, "🪵", "Space for six people and one cake."],
  ["Office chair Pro", "chairs", 28900, 4.5, 9, "🪑", "Supports your back for eight hours."],
  ["Wooden stool", "chairs", 3990, 4.3, 25, "🌳", "Simple, stable and easy to stack."],
  ["Lounge chair", "chairs", 34900, 4.8, 3, "😌", "You will not want to stand up again."],
  ["Wall shelf", "storage", 5990, 4.4, 14, "📚", "Three boards for your favorite books."],
  ["Box set", "storage", 2990, 4.0, 40, "📦", "Four boxes that end the chaos."],
  ["Coat rack", "storage", 7990, 3.8, 6, "🧥", "Eight hooks, and it never falls over."],
  ["Drawer unit", "storage", 18900, 4.6, 0, "🗄️", "Five drawers on quiet wheels."],
];

const products: Product[] = rows.map(
  ([name, category, priceInCents, rating, stock, icon, description], index) => ({
    id: index + 1,
    slug: name.toLowerCase().replaceAll(" ", "-"),
    name,
    category,
    priceInCents,
    rating,
    stock,
    icon,
    description,
  }),
);

const PAGE_SIZE = 6;

const sorters: Record<string, (a: Product, b: Product) => number> = {
  "price-asc": (a, b) => a.priceInCents - b.priceInCents,
  "price-desc": (a, b) => b.priceInCents - a.priceInCents,
  rating: (a, b) => b.rating - a.rating,
};

const json = (body: unknown, status = 200) => Response.json(body, { status });

function findProducts(params: URLSearchParams) {
  const q = params.get("q")?.toLowerCase() ?? "";
  const category = params.get("category");
  const found = products
    .filter((product) => product.name.toLowerCase().includes(q))
    .filter((product) => !category || product.category === category)
    .filter((product) => params.get("inStock") !== "true" || product.stock > 0)
    .toSorted(sorters[params.get("sort") ?? ""] ?? (() => 0));

  const pageCount = Math.max(1, Math.ceil(found.length / PAGE_SIZE));
  const page = Math.min(Number(params.get("page") ?? 1), pageCount);
  const start = (page - 1) * PAGE_SIZE;
  return { items: found.slice(start, start + PAGE_SIZE), total: found.length, page, pageCount };
}

type OrderInput = {
  customer: Record<string, string>;
  items: { productId: number; quantity: number }[];
};

const finishedOrders = new Map<string, { id: string; total: number }>();

function createOrder(key: string, { customer, items }: OrderInput) {
  const existing = finishedOrders.get(key);
  if (existing) return json(existing, 201);

  if (customer.email.endsWith("@example.org")) {
    return json(
      { message: "Please check your input", errors: { email: "We can't deliver to this address" } },
      422,
    );
  }

  let total = 0;
  for (const { productId, quantity } of items) {
    const product = products.find((item) => item.id === productId);
    if (!product || product.stock < quantity) {
      return json({ message: `Sorry, "${product?.name}" is not available any more` }, 409);
    }
    total += product.priceInCents * quantity;
  }
  for (const { productId, quantity } of items) {
    const product = products.find((item) => item.id === productId);
    if (product) product.stock -= quantity;
  }

  const order = { id: `A-${1001 + finishedOrders.size}`, total };
  finishedOrders.set(key, order);
  return json(order, 201);
}

async function answer(request: Request): Promise<Response> {
  const { pathname, searchParams } = new URL(request.url);

  if (request.method === "POST" && pathname === "/api/orders") {
    return createOrder(request.headers.get("Idempotency-Key") ?? "", await request.json());
  }
  if (pathname === "/api/products") return json(findProducts(searchParams));
  if (pathname === "/api/products/by-ids") {
    const ids = searchParams.get("ids")?.split(",").map(Number) ?? [];
    return json(products.filter((product) => ids.includes(product.id)));
  }
  const slug = pathname.replace("/api/products/", "");
  const product = products.find((item) => item.slug === slug);
  return product ? json(product) : json({ message: "This product doesn't exist" }, 404);
}

/** Works like the real `fetch`, but the answers come from this file. */
export async function fetch(url: string, init?: RequestInit): Promise<Response> {
  const request = new Request(new URL(url, window.location.origin), init);
  const delay = import.meta.env.MODE === "test" ? 0 : 500;
  await new Promise((resolve) => setTimeout(resolve, delay));
  request.signal.throwIfAborted();
  return answer(request);
}
```
:::

Notice one thing in `createOrder`: **the server calculates the total itself.** It receives only ids and quantities, never a price. Otherwise a user could change the request in the browser and buy a table for one cent.

### Small components

```ts
// src/lib/cn.ts
import { clsx } from "clsx";
import type { ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...classes: ClassValue[]) {
  return twMerge(clsx(classes));
}
```

```tsx
// src/ui/Button.tsx
import type { ComponentProps } from "react";
import { cn } from "../lib/cn";
import { buttonStyles } from "./buttonStyles";
import type { ButtonVariant } from "./buttonStyles";

type Props = ComponentProps<"button"> & { variant?: ButtonVariant };

function Button({ variant = "primary", type = "button", className, ...rest }: Props) {
  return <button type={type} className={cn(buttonStyles(variant), className)} {...rest} />;
}

export default Button;
```

```ts
// src/ui/buttonStyles.ts
import { cn } from "../lib/cn";

const variants = {
  primary: "bg-brand text-white hover:bg-brand-strong",
  secondary: "border border-line bg-white hover:bg-stone-100",
};

export type ButtonVariant = keyof typeof variants;

export function buttonStyles(variant: ButtonVariant = "primary") {
  return cn(
    "inline-flex h-11 cursor-pointer items-center justify-center rounded-lg px-4 font-semibold",
    "disabled:cursor-not-allowed disabled:opacity-50",
    variants[variant],
  );
}
```

Why are the classes in their own function? "Go to checkout" is a **link**, because it opens another page. But it should look like a button: `<Link className={buttonStyles()}>`. The look and the element are independent.

```tsx
// src/ui/TextField.tsx
import { useId } from "react";
import type { ComponentProps } from "react";
import { cn } from "../lib/cn";

type Props = ComponentProps<"input"> & { label: string; error?: string };

function TextField({ label, error, className, ...rest }: Props) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block font-medium">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={error !== undefined}
        aria-describedby={error ? errorId : undefined}
        className={cn(
          "h-11 w-full rounded-lg border border-stone-500 bg-white px-3",
          error && "border-red-700",
        )}
        {...rest}
      />
      {error && (
        <p id={errorId} className="mt-1 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

export default TextField;
```

`TextField` solves the label, the error and the connection for screen readers **once**. In the checkout, we use it five times.

## 6. Check yourself

1. Why does the cart not contain the price?
2. Why does the server not accept a total from the browser?
3. What is `0.1 + 0.2` in JavaScript, and what do we do about it?

::: details Show the answers
1. The price belongs to the server and can change. The cart keeps only ids and quantities.
2. The user can change every request. So the server uses its own prices.
3. `0.30000000000000004`. We calculate with whole cents.
:::

In the next lesson, the first page appears on the screen: the catalog.
