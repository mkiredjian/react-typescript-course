# Lesson 89: Loading data with the router

Module 7, Chapter 3. The goal is to know the "data mode" of React Router, and to decide when it helps you.

## What problem does it solve?

With `useEffect`, a page loads its data **after** it was rendered (Lesson 61):

```text
click → render the page → effect → loading... → data → render again
```

Each page needs its own code for loading, errors and race conditions. With nested pages it gets slower: the child starts to load only when the parent has finished.

In **data mode**, the router loads the data **before** it shows the page:

```text
click → the router loads the data (the old page stays) → render the page with its data
```

The router knows all routes from the beginning. So it can start all requests of the nested routes at the same time.

## The parts

| Part | What it does | Similar in Spring |
| --- | --- | --- |
| `loader` | Reads data for a page | A method with `@GetMapping` |
| `action` | Changes data after a form was sent | A method with `@PostMapping` |
| `errorElement` | Is shown if something fails | `@ExceptionHandler` |

The routes are now **objects**, not components:

```tsx
const router = createBrowserRouter([
  {
    path: "/products",
    loader: loadProducts,
    element: <ProductsPage />,
  },
]);
```

`main.tsx` renders the router. There is no `<BrowserRouter>` any more:

```tsx
import { RouterProvider } from "react-router/dom";

createRoot(document.getElementById("root")!).render(<RouterProvider router={router} />);
```

Notice the import from `react-router/dom`. Everything else comes from `react-router`.

## A complete example

The "server" is a small file that waits before it answers:

```ts
// src/api.ts
export type Product = { id: number; name: string; price: number };

let products: Product[] = [
  { id: 1, name: "Laptop", price: 900 },
  { id: 2, name: "Mouse", price: 20 },
];

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function fetchProducts(): Promise<Product[]> {
  await wait(600);
  return products;
}

export async function fetchProduct(id: number): Promise<Product | undefined> {
  await wait(600);
  return products.find((product) => product.id === id);
}

export async function saveProduct(name: string, price: number): Promise<Product> {
  await wait(600);
  const product = { id: products.length + 1, name, price };
  products = [...products, product];
  return product;
}
```

### The list: a loader and an action

```tsx
// src/ProductsPage.tsx
import { Form, Link, redirect, useActionData, useLoaderData, useNavigation } from "react-router";
import type { ActionFunctionArgs } from "react-router";
import { fetchProducts, saveProduct } from "./api";

export async function productsLoader() {
  return { products: await fetchProducts() };
}

export async function productsAction({ request }: ActionFunctionArgs) {
  const form = await request.formData();
  const name = String(form.get("name")).trim();
  const price = Number(form.get("price"));

  if (name === "") return { error: "Please enter a name" };
  if (!(price > 0)) return { error: "The price must be greater than 0" };

  const product = await saveProduct(name, price);
  return redirect(`/products/${product.id}`);
}

export function ProductsPage() {
  const { products } = useLoaderData<typeof productsLoader>();
  const result = useActionData<typeof productsAction>();
  const navigation = useNavigation();
  const isSaving = navigation.formMethod === "POST";

  return (
    <>
      <h3>Products</h3>
      <ul>
        {products.map((product) => (
          <li key={product.id}>
            <Link to={`/products/${product.id}`}>{product.name}</Link>
          </li>
        ))}
        <li>
          <Link to="/products/99">A product that doesn't exist</Link>
        </li>
      </ul>
      <Form method="post">
        <input name="name" aria-label="Name" placeholder="Name" />
        <input name="price" aria-label="Price" placeholder="Price" size={6} />
        <button disabled={isSaving}>{isSaving ? "Saving..." : "Add"}</button>
        {result && <p className="error">{result.error}</p>}
      </Form>
    </>
  );
}
```

### The detail page and the error page

```tsx
// src/ProductPage.tsx
import { Link, data, isRouteErrorResponse, useLoaderData, useRouteError } from "react-router";
import type { LoaderFunctionArgs } from "react-router";
import { fetchProduct } from "./api";

export async function productLoader({ params }: LoaderFunctionArgs) {
  const product = await fetchProduct(Number(params.productId));
  if (!product) throw data("This product doesn't exist", { status: 404 });
  return { product };
}

export function ProductPage() {
  const { product } = useLoaderData<typeof productLoader>();
  return (
    <>
      <h3>{product.name}</h3>
      <p>€{product.price}</p>
      <Link to="/products">All products</Link>
    </>
  );
}

export function ProductError() {
  const error = useRouteError();
  const message = isRouteErrorResponse(error) ? String(error.data) : "Something went wrong";
  return (
    <p role="alert">
      {message}. <Link to="/products">All products</Link>
    </p>
  );
}
```

### The router

```tsx
// src/DataDemo.tsx
import { Outlet, createMemoryRouter, useNavigation } from "react-router";
import { RouterProvider } from "react-router/dom";
import AddressBar from "./AddressBar";
import { ProductError, ProductPage, productLoader } from "./ProductPage";
import { ProductsPage, productsAction, productsLoader } from "./ProductsPage";

function Layout() {
  const navigation = useNavigation();
  const isLoading = navigation.state !== "idle";

  return (
    <>
      <AddressBar />
      <p className="hint">Router: {navigation.state}</p>
      <div style={{ opacity: isLoading ? 0.5 : 1 }}>
        <Outlet />
      </div>
    </>
  );
}

const router = createMemoryRouter(
  [
    {
      path: "/",
      element: <Layout />,
      hydrateFallbackElement: <p>Loading the app...</p>,
      children: [
        {
          path: "products",
          loader: productsLoader,
          action: productsAction,
          element: <ProductsPage />,
        },
        {
          path: "products/:productId",
          loader: productLoader,
          element: <ProductPage />,
          errorElement: <ProductError />,
        },
      ],
    },
  ],
  { initialEntries: ["/products"] },
);

function DataDemo() {
  return <RouterProvider router={router} />;
}

export default DataDemo;
```

<LiveDemo name="l89-1/DataDemo" />

In your own app, write `createBrowserRouter([...])` instead of `createMemoryRouter`, and remove `AddressBar` and `initialEntries`.

**Try this:** open a product and watch the line "Router". Open the product that doesn't exist. Add a product without a name, and then a correct one.

## Line by line

**The loader**

1. It is a normal function **outside** the component, so it can't use hooks.
2. It receives `params` and `request`. Search parameters are in `new URL(request.url).searchParams`.
3. `useLoaderData<typeof productsLoader>()` takes the type from the loader. You don't write it twice.
4. `throw data("...", { status: 404 })` stops the page and shows the `errorElement`. The rest of the app stays.

**The action**

1. `<Form method="post">` doesn't send the page to a server. The router calls your `action` with the form data.
2. If the action returns an object, the page can show it with `useActionData`. We use it for error messages.
3. If it returns `redirect(...)`, the page changes.
4. After each action, the router **calls the loaders on the page again**. So lists are up to date without extra code.

`form.get("name")` is typed as `FormDataEntryValue | null` (text, a file or nothing). `String(...)` makes it text.

**The state of the router**

| `navigation.state` | Meaning |
| --- | --- |
| `"idle"` | Nothing is happening |
| `"submitting"` | An action is running |
| `"loading"` | The loaders of the next page are running |

`hydrateFallbackElement` is shown only at the very beginning, when there is no old page yet.

## Protecting pages in data mode

`RequireAuth` from Lesson 88 has a weakness here: the loaders run **before** the components. So the request would be sent, although the user isn't logged in. Check earlier, with a **middleware**:

```tsx
const requireUser: MiddlewareFunction = async ({ request }) => {
  const user = await getCurrentUser();
  if (!user) {
    const { pathname } = new URL(request.url);
    throw redirect(`/login?next=${encodeURIComponent(pathname)}`);
  }
};

const router = createBrowserRouter([
  { path: "/login", element: <LoginPage /> },
  {
    middleware: [requireUser],
    element: <AccountLayout />,
    children: [{ path: "/account", loader: accountLoader, element: <AccountPage /> }],
  },
]);
```

A middleware runs before the loaders of its route and all children, like a servlet filter. Remember to check `next` after the login (Lesson 88). And the server must still check each request.

## Do I need data mode?

| | Declarative mode | Data mode |
| --- | --- | --- |
| Setup | Very simple | A little more |
| Loading data | You choose: TanStack Query, for example | Loaders are included |
| Data starts to load | When the page renders | On the click |
| Cache between pages | From your data library | None. Going back loads again |
| Warning before leaving a page (`useBlocker`) | No | Yes |

- **A small app, or an app with TanStack Query** (Module 8): declarative mode is enough.
- **Many pages with data and forms, and no data library:** data mode saves a lot of code.
- **Both together** also works: the loader starts the request, and TanStack Query keeps the result.

There is no wrong choice. You can change from the first to the second later, because links, `Outlet` and parameters stay the same.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| A hook inside a loader | Use `params` and `request` |
| `<form>` instead of `<Form>` | The browser loads the whole page again |
| `createBrowserRouter` **inside** a component | A new router with each render. Create it once, outside |
| `<Routes>` for the pages, but `useLoaderData` in them | Loaders work only with the objects of a data router |
| `return` instead of `throw` for a 404 | The page renders without its data |

## Exercises

**Exercise 1.** Write a loader for `/search?q=laptop` that calls `searchProducts(query)`.

**Exercise 2.** A page has an `action` that deletes a product. After deleting, the list on the page is up to date, although nobody wrote code for it. Why?

**Exercise 3.** Show the text "Loading..." in the layout while the next page is loading.

## Solutions

**Exercise 1.**

```tsx
export async function searchLoader({ request }: LoaderFunctionArgs) {
  const query = new URL(request.url).searchParams.get("q") ?? "";
  return { products: await searchProducts(query) };
}
```

**Exercise 2.** After each action, the router calls the loaders of the current page again.

**Exercise 3.**

```tsx
const navigation = useNavigation();
{navigation.state === "loading" && <p role="status">Loading...</p>}
```
