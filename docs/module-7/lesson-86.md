# Lesson 86: URL parameters

Module 7, Chapter 2. The goal is to use one route for a thousand products.

## What problem do they solve?

You can't write a route for each product:

```tsx
<Route path="/products/1" element={<LaptopPage />} />
<Route path="/products/2" element={<MousePage />} />
```

A **URL parameter** is a placeholder in the path. It starts with a colon:

```tsx
<Route path="/products/:productId" element={<ProductPage />} />
```

```text
/products/:productId
/products/2            →  productId is "2"
/products/abc          →  productId is "abc"
/products              →  no match
/products/2/reviews    →  no match
```

It is the same idea as `@PathVariable` in Spring.

## Reading the parameter

`useParams` gives you an object with all parameters:

```ts
// src/products.ts
export type Product = { id: number; name: string; price: number };

export const products: Product[] = [
  { id: 1, name: "Laptop", price: 900 },
  { id: 2, name: "Mouse", price: 20 },
  { id: 3, name: "Desk", price: 250 },
];
```

```tsx
// src/ProductRoutes.tsx
import { Link, Route, Routes, useParams } from "react-router";
import DemoBrowser from "./DemoBrowser";
import { products } from "./products";

function ProductsPage() {
  return (
    <>
      <h3>Products</h3>
      <ul>
        {products.map((product) => (
          <li key={product.id}>
            <Link to={`/products/${product.id}`}>{product.name}</Link>
          </li>
        ))}
      </ul>
    </>
  );
}

function ProductPage() {
  const { productId } = useParams();
  const product = products.find((item) => item.id === Number(productId));

  if (!product) {
    return (
      <p role="alert">
        There is no product "{productId}". <Link to="/products">See all products</Link>
      </p>
    );
  }

  return (
    <article>
      <h3>{product.name}</h3>
      <p>€{product.price}</p>
      <Link to="/products">Back to all products</Link>
    </article>
  );
}

function ProductRoutes() {
  return (
    <DemoBrowser start="/products">
      <Routes>
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/products/:productId" element={<ProductPage />} />
      </Routes>
    </DemoBrowser>
  );
}

export default ProductRoutes;
```

<LiveDemo name="l86-1/ProductRoutes" />

Try `/products/2`, `/products/99` and `/products/abc` in the address field.

## Two facts about the type

Point at `productId` in VS Code. Its type is `string | undefined`.

**1. It is always text.** An address contains only characters, so `"2"` is not `2`:

```tsx
products.find((item) => item.id === productId); // ❌ number and string
```

TypeScript finds this mistake: *This comparison appears to be unintentional because the types 'number' and 'string | undefined' have no overlap.*

**2. It can be `undefined`.** TypeScript doesn't know in which route the component is used. If someone uses `ProductPage` in a route without `:productId`, the parameter is missing.

### Never trust the address

The user can write anything there. An address is input, like a form field. So check it:

```ts
// src/parseId.ts
export function parseId(text: string | undefined): number | null {
  if (text === undefined || !/^\d+$/.test(text)) return null;
  return Number(text);
}
```

| Text | `Number(text)` | `parseId(text)` |
| --- | --- | --- |
| `"2"` | `2` | `2` |
| `"abc"` | `NaN` | `null` |
| `""` | `0` | `null` |
| `"1e3"` | `1000` | `null` |
| `undefined` | `NaN` | `null` |

In the demo, `Number` is enough, because we only search in a list and `NaN` finds nothing. Before you send the value to a server, use a function like `parseId`.

**Avoid** `productId!` or `productId as string`. They silence TypeScript, but they don't check anything.

## The component stays when the parameter changes

This is the most common surprise with parameters. The user goes from product 1 directly to product 2:

```text
/products/1  →  /products/2      the same route, the same component
```

React sees `ProductPage` at the same place, so it **keeps the component and its state** (Lesson 56). Only the parameter is new.

```tsx
// src/KeepStateDemo.tsx
import { useState } from "react";
import { Link, Route, Routes, useParams } from "react-router";
import DemoBrowser from "./DemoBrowser";

function QuantityForm() {
  const [quantity, setQuantity] = useState(1);
  return (
    <p>
      Quantity: {quantity} <button onClick={() => setQuantity(quantity + 1)}>+1</button>
    </p>
  );
}

function ProductPage() {
  const { productId } = useParams();
  return (
    <>
      <h3>Product {productId}</h3>
      <p className="hint">Without a key:</p>
      <QuantityForm />
      <p className="hint">With a key:</p>
      <QuantityForm key={productId} />
    </>
  );
}

function KeepStateDemo() {
  return (
    <DemoBrowser start="/products/1">
      <Link to="/products/1">Product 1</Link> <Link to="/products/2">Product 2</Link>
      <Routes>
        <Route path="/products/:productId" element={<ProductPage />} />
      </Routes>
    </DemoBrowser>
  );
}

export default KeepStateDemo;
```

<LiveDemo name="l86-2/KeepStateDemo" />

Increase both numbers, then open the other product. The first number stays, although it belongs to the old product. `key={productId}` tells React: "another product is another component", so it starts from the beginning.

The same is true for effects. If you load data with `useEffect`, the parameter must be a dependency:

```tsx
useEffect(() => {
  // load the product
}, [productId]); // ✅ runs again for each product
```

## More patterns

| Path | Example | Parameters |
| --- | --- | --- |
| `/users/:userId/orders/:orderId` | `/users/7/orders/31` | `userId: "7"`, `orderId: "31"` |
| `/:language?/help` | `/help`, `/de/help` | `language` is optional |
| `/files/*` | `/files/2026/report.pdf` | `"*"` is `"2026/report.pdf"` |

Special characters are encoded and decoded for you when you **read** a parameter. When you **build** an address from free text, encode it yourself:

```tsx
<Link to={`/tags/${encodeURIComponent(tag)}`}>{tag}</Link>
```

Without it, a tag like `C/C++` would create an extra `/`, and no route would match.

## Good addresses

| Avoid | Better | Why |
| --- | --- | --- |
| `/showProduct?id=2` | `/products/2` | Short, and the same for all things |
| `/product/2` and `/products` | `/products/2` and `/products` | One word for one thing |
| `/products/2/edit/now/form` | `/products/2/edit` | Only what is needed |
| `/users/anna@mail.com` | `/users/7` | Addresses are saved in many places. Don't put personal data there |

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `path="/products/{id}"` | A colon: `path="/products/:id"` |
| The name differs: `:id` in the path, `productId` in the code | `useParams` returns `undefined`. Use the same name |
| Comparing the text with a number | Convert it first |
| No answer for an unknown id | Show "not found" with a link |
| Copying the parameter into state | Read it with `useParams` each time |

## Exercises

**Exercise 1.** The path is `/teams/:teamId/members/:memberId`. What does `useParams` return for `/teams/red/members/12`?

**Exercise 2.** Find two mistakes:

```tsx
<Route path="/orders/:id" element={<OrderPage />} />

function OrderPage() {
  const { orderId } = useParams();
  const order = orders.find((item) => item.id === orderId!); // item.id is a number
  return <h1>{order?.title}</h1>;
}
```

**Exercise 3.** A page has a comment field. When the user opens the next product, the text of the old comment is still there. Why, and what is the fix?

## Solutions

**Exercise 1.** `{ teamId: "red", memberId: "12" }`. Both are text.

**Exercise 2.** The names differ (`:id` and `orderId`), and text is compared with a number. There is also no message for an unknown order.

```tsx
const { id } = useParams();
const order = orders.find((item) => item.id === parseId(id));
if (!order) return <p>This order doesn't exist.</p>;
```

**Exercise 3.** The route is the same, so React keeps the component and its state. Give the form `key={productId}`.
