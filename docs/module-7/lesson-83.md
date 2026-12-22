# Lesson 83: What routing is, and your first routes

Module 7, Chapter 1. The goal is to give each page of your app its own address.

## What problem does it solve?

Until now, our apps had one page. You can imitate several pages with state:

```tsx
const [page, setPage] = useState("home");
return page === "home" ? <Home /> : <Products />;
```

It works, but the address in the browser never changes. So:

- The **Back** button leaves your app completely.
- After a **refresh**, the user is on the first page again.
- Nobody can **share a link** to a product or save it as a bookmark.

**Routing** connects the address with the components. The address decides what the user sees.

```text
/                →  <HomePage />
/products        →  <ProductsPage />
/products/42     →  <ProductPage />
anything else    →  <NotFoundPage />
```

## Server routing and client routing

| | Classic website | React app with a router |
| --- | --- | --- |
| Click on a link | The browser asks the server for a new HTML page | JavaScript changes the address and renders other components |
| Page loads completely again | Yes | No |
| State in memory | Lost | Kept, if its component stays on the page |
| Speed after the first page | Depends on the server | Usually immediate |

An app like this is called a **single-page application** (SPA). There is one HTML file, and React changes its content.

You may know the first column from Spring MVC, where `@GetMapping("/products")` returns a view. Here the same decision is made in the browser.

## Installation

React has no router of its own. The most popular library is **React Router**.

```powershell
npm install react-router
```

### Which version and which mode?

This course uses **React Router 8**. Older tutorials differ in a few points:

| Version | What you will see | Today |
| --- | --- | --- |
| 5 | `<Switch>`, `useHistory` | `<Routes>`, `useNavigate` |
| 6 and 7 | `import ... from "react-router-dom"` | `import ... from "react-router"` |
| 8 | The package `react-router-dom` doesn't exist in this version | React 19.2.7 or newer is needed |

The library also has three **modes**:

| Mode | In short | In this course |
| --- | --- | --- |
| Declarative | Routes are components. Simple | Lessons 83–88 and 91 |
| Data | Routes are objects, and they can also load data | Lesson 89 |
| Framework | A complete framework with a server, similar to Next.js | Only mentioned |

`Link`, nested routes and parameters work the same way in all three. So nothing you learn first is lost.

## The first routes

The router must be around the whole app. The usual place is `main.tsx`:

```tsx
// main.tsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import App from "./App";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
```

`BrowserRouter` watches the address of the browser and tells the components below it when the address changes. It is a context provider (Lesson 65).

### A small browser for the demos

The live demos on this site have a problem: this page already has an address, and a demo must not change it. So the demos use `MemoryRouter`. It works the same way, but keeps the address **in memory**.

These two components add an address field, so that you can see and change it:

```tsx
// src/AddressBar.tsx
import type { SubmitEvent } from "react";
import { useLocation, useNavigate } from "react-router";

function AddressBar() {
  const location = useLocation();
  const navigate = useNavigate();
  const address = location.pathname + location.search;

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = new FormData(event.currentTarget).get("address");
    navigate(String(input));
  }

  return (
    <form className="card" key={location.key} onSubmit={handleSubmit}>
      <button type="button" aria-label="Back" onClick={() => navigate(-1)}>
        ←
      </button>
      <button type="button" aria-label="Forward" onClick={() => navigate(1)}>
        →
      </button>
      <input name="address" aria-label="Address" defaultValue={address} />
      <button>Go</button>
    </form>
  );
}

export default AddressBar;
```

```tsx
// src/DemoBrowser.tsx
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router";
import AddressBar from "./AddressBar";

type Props = { start?: string; children: ReactNode };

function DemoBrowser({ start = "/", children }: Props) {
  return (
    <MemoryRouter initialEntries={[start]}>
      <AddressBar />
      {children}
    </MemoryRouter>
  );
}

export default DemoBrowser;
```

You don't need these files in your project. **Wherever a demo has `<DemoBrowser>`, your own app has `<BrowserRouter>` in `main.tsx`.** Everything inside is the same.

`useLocation` and `useNavigate` are explained in Lesson 84. The `key` makes React create a new form for each address, so the field always shows the current one (Lesson 56).

### Routes and links

```tsx
// src/FirstRoutes.tsx
import { Link, Route, Routes } from "react-router";
import DemoBrowser from "./DemoBrowser";

function HomePage() {
  return <h3>Welcome to the shop</h3>;
}

function ProductsPage() {
  return (
    <>
      <h3>Products</h3>
      <p>Laptop, Mouse, Desk</p>
    </>
  );
}

function NotFoundPage() {
  return (
    <>
      <h3>Page not found</h3>
      <p>
        <Link to="/">Go to the home page</Link>
      </p>
    </>
  );
}

function FirstRoutes() {
  return (
    <DemoBrowser>
      <nav>
        <Link to="/">Home</Link> <Link to="/products">Products</Link>{" "}
        <Link to="/jobs">Jobs</Link>
      </nav>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/products" element={<ProductsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </DemoBrowser>
  );
}

export default FirstRoutes;
```

<LiveDemo name="l83-1/FirstRoutes" />

Try it: click on the links, then use the arrows. Also write `/products` or `/hello` into the address field and press **Go**.

**Line by line:**

1. `<Routes>` looks at the address and chooses **one** matching `<Route>`.
2. `path` is the address, and `element` is what to render. Notice that `element` receives JSX (`<HomePage />`), not the name of the component.
3. `path="*"` matches everything that no other route matches. This is your "404" page.
4. `<Link to="...">` is a link that changes the address without loading the page again.
5. The `<nav>` is outside `<Routes>`, so it stays on the page all the time.

### Does the order of the routes matter?

No. React Router chooses the **most specific** route, not the first one. `/products/new` wins against `/products/:id`, wherever you write it. In version 5 the order was important, so old tutorials warn about it.

## `Link` or `<a>`?

```tsx
<a href="/products">Products</a>     // loads the whole page again
<Link to="/products">Products</Link> // changes only the content
```

With `<a>`, the browser starts your app from zero: all JavaScript runs again, and all state is lost.

| Target | Use |
| --- | --- |
| A page of your own app | `Link` |
| Another website | `<a href="https://...">` |
| A file, an email address | `<a href>` |

`Link` still creates a real `<a>` element in the HTML. So a right click, opening in a new tab, the keyboard and screen readers work as usual. That is the reason not to use a `<button>` or a `<div onClick>` for navigation.

## Common mistakes

| Mistake | What happens | Fix |
| --- | --- | --- |
| `element={HomePage}` | A type error | `element={<HomePage />}` |
| No router around the app | `useLocation() may be used only in the context of a <Router> component` or a similar message | Put `BrowserRouter` in `main.tsx` |
| `<a href>` for your own pages | The state is lost | `Link` |
| No `path="*"` | An empty page for wrong addresses | Add a "not found" page |
| Importing from `react-router-dom` | The package can't be found, or an old version is installed | Import from `react-router` |

## Exercises

**Exercise 1.** Add a page `/about` with the text "We sell good things since 2020", and a link to it.

**Exercise 2.** The user opens `/contact`. What do they see, and why?

```tsx
<Routes>
  <Route path="/" element={<HomePage />} />
  <Route path="/products" element={<ProductsPage />} />
</Routes>
```

**Exercise 3.** Name three things that work with a router, but not with `useState("home")`.

## Solutions

**Exercise 1.**

```tsx
function AboutPage() {
  return <p>We sell good things since 2020</p>;
}

<Link to="/about">About</Link>
<Route path="/about" element={<AboutPage />} />
```

**Exercise 2.** Nothing. No route matches, so `<Routes>` renders nothing. In development, the console shows a warning: `No routes matched location "/contact"`.

**Exercise 3.** The Back button, a refresh, and sharing or saving a link.
