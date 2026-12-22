# Lesson 84: Links and navigation

Module 7, Chapter 1. The goal is to show the user where they are, and to change the page from code.

## `NavLink`: a link that knows if it is active

A menu should show which page is open. `NavLink` is a `Link` that does this for you:

```css
/* src/menu.css */
.menu a {
  margin-right: 12px;
}

.menu a.active {
  font-weight: 700;
  text-decoration: none;
}
```

```tsx
// src/MenuDemo.tsx
import { NavLink, Route, Routes } from "react-router";
import DemoBrowser from "./DemoBrowser";
import "./menu.css";

function MenuDemo() {
  return (
    <DemoBrowser start="/products">
      <nav className="menu">
        <NavLink to="/">Home</NavLink>
        <NavLink to="/products" end>
          Products
        </NavLink>
        <NavLink to="/products/new">New product</NavLink>
      </nav>
      <Routes>
        <Route path="/" element={<h3>Home</h3>} />
        <Route path="/products" element={<h3>All products</h3>} />
        <Route path="/products/new" element={<h3>Add a product</h3>} />
      </Routes>
    </DemoBrowser>
  );
}

export default MenuDemo;
```

<LiveDemo name="l84-1/MenuDemo" />

**What happens?**

- The active link gets the class `active`. You only write the CSS.
- It also gets `aria-current="page"`, so a screen reader says "current page".
- `end` means "only if the address **ends** here". Without `end`, "Products" would also be active on `/products/new`, because that address starts with `/products`.

For other styles, `className` can be a function:

```tsx
<NavLink to="/cart" className={({ isActive }) => (isActive ? "tab tab-active" : "tab")}>
  Cart
</NavLink>
```

## `useNavigate`: change the page from code

Sometimes no link is clicked, but the page should change: after saving a form, for example.

```tsx
// src/SaveDemo.tsx
import { useState } from "react";
import type { SubmitEvent } from "react";
import { Link, Route, Routes, useLocation, useNavigate } from "react-router";
import DemoBrowser from "./DemoBrowser";

function ProductsPage() {
  const location = useLocation();
  const message: unknown = location.state?.message;

  return (
    <>
      <h3>Products</h3>
      {typeof message === "string" && <p role="status">✅ {message}</p>}
      <Link to="/products/new">Add a product</Link>
    </>
  );
}

function NewProductPage() {
  const navigate = useNavigate();
  const [name, setName] = useState("");

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    navigate("/products", {
      replace: true,
      state: { message: `${name} was saved` },
    });
  }

  return (
    <form onSubmit={handleSubmit}>
      <h3>New product</h3>
      <label>
        Name{" "}
        <input required value={name} onChange={(event) => setName(event.target.value)} />
      </label>
      <button>Save</button>
      <button type="button" onClick={() => navigate(-1)}>
        Cancel
      </button>
    </form>
  );
}

function SaveDemo() {
  return (
    <DemoBrowser start="/products">
      <Routes>
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/products/new" element={<NewProductPage />} />
      </Routes>
    </DemoBrowser>
  );
}

export default SaveDemo;
```

<LiveDemo name="l84-2/SaveDemo" />

**The parts:**

| Code | Meaning |
| --- | --- |
| `navigate("/products")` | Go to this address |
| `navigate(-1)` | One step back, like the Back button |
| `{ replace: true }` | Replace the current address in the history, and don't add a new one |
| `{ state: ... }` | Send a small piece of data with the navigation. It is not visible in the address |

### Why `replace`?

The browser keeps a list of the visited addresses. Compare what the Back button does after saving:

```text
without replace:  /products → /products/new → /products     Back opens the form again
with replace:     /products → /products                     Back doesn't show the form
```

Use `replace` when the previous page makes no sense any more: after a login, after saving, after deleting.

### Why is `message` typed as `unknown`?

`location.state` has the type `any`, because React Router can't know what was sent. If the user opens the address directly, it is `null`. So we start with `unknown` and check it (Lesson 35).

The state stays after a refresh with `BrowserRouter`, so the message would appear again. For short messages, the notification system from Lesson 82 is a better tool. For data that a page **needs**, use the address (Lessons 86 and 87).

## `useLocation`: where am I?

For the address `/products?sort=price#reviews`:

```tsx
const location = useLocation();

location.pathname; // "/products"
location.search;   // "?sort=price"
location.hash;     // "#reviews"
```

A component that uses `useLocation` renders again when the address changes.

## `Navigate`: a redirect as a component

An old address should lead to the new one:

```tsx
<Route path="/shop" element={<Navigate to="/products" replace />} />
```

When `Navigate` renders, it changes the address immediately.

## Which one do I use?

| Situation | Use |
| --- | --- |
| The user clicks on something that opens a page | `Link` or `NavLink` |
| Something finished, then the page changes | `useNavigate` in the event handler |
| The page must not be shown here | `Navigate` |

**Original:**

```tsx
<button onClick={() => navigate("/products")}>Products</button>
```

**Improved:**

```tsx
<Link to="/products">Products</Link>
```

**The difference:** the link can be opened in a new tab, and the browser shows its address when you point at it. A screen reader also announces it correctly. If it should **look** like a button, use CSS.

## Common mistakes

**Calling `navigate` while rendering:**

```tsx
function AccountPage({ user }: { user: User | null }) {
  const navigate = useNavigate();
  if (!user) navigate("/login"); // ❌ a side effect during the render
  return <h1>Hello</h1>;
}
```

React Router shows the warning `You should call navigate() in a React.useEffect(), not when your component is first rendered.` The simplest fix is `if (!user) return <Navigate to="/login" replace />;`.

| Other mistakes | Fix |
| --- | --- |
| `to="products"` instead of `to="/products"` in a menu | Without `/`, the address is relative (Lesson 85). Start menu links with `/` |
| "Products" stays active on all pages below it | Add `end` |
| Important data in `state` | Put it into the address |

## Exercises

**Exercise 1.** After deleting a product, the user should see the list, and Back must not open the deleted product. Write the line.

**Exercise 2.** Link, `useNavigate` or `Navigate`? (a) A logo that leads to the home page. (b) The payment was successful. (c) `/old-contact` is now `/contact`.

**Exercise 3.** Which links are active on `/orders/7`?

```tsx
<NavLink to="/orders">A</NavLink>
<NavLink to="/orders" end>B</NavLink>
<NavLink to="/orders/7">C</NavLink>
```

## Solutions

**Exercise 1.** `navigate("/products", { replace: true });`

**Exercise 2.** (a) `Link`. (b) `useNavigate` with `replace`. (c) `Navigate`.

**Exercise 3.** A and C. B has `end`, and the address doesn't end with `/orders`.
