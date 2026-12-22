# Lesson 90: Routing in real apps

Module 7, Chapter 3. The goal is to solve the small problems that appear when an app with a router goes online.

## 1. Load each page only when it is needed

Without extra work, a visitor of the home page also downloads the code of the admin area. Routes are the best place to split the code (Lesson 77):

```tsx
// src/ReportPage.tsx
function ReportPage() {
  return (
    <>
      <h3 tabIndex={-1}>Report</h3>
      <p>This page was loaded only now.</p>
    </>
  );
}

export default ReportPage;
```

```tsx
// src/usePageFocus.ts
import { useEffect, useRef } from "react";
import { useLocation } from "react-router";

export function usePageFocus() {
  const { pathname } = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  const lastPath = useRef(pathname);

  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    mainRef.current?.focus();
  }, [pathname]);

  return mainRef;
}
```

```tsx
// src/LazyDemo.tsx
import { Suspense, lazy } from "react";
import { NavLink, Outlet, Route, Routes, useLocation } from "react-router";
import DemoBrowser from "./DemoBrowser";
import { usePageFocus } from "./usePageFocus";

const ReportPage = lazy(async () => {
  await new Promise((resolve) => setTimeout(resolve, 800)); // only for the demo
  return import("./ReportPage");
});

function Layout() {
  const mainRef = usePageFocus();
  const { pathname } = useLocation();

  return (
    <>
      <nav>
        <NavLink to="/">Home</NavLink> <NavLink to="/report">Report</NavLink>
      </nav>
      <main ref={mainRef} tabIndex={-1} className="card">
        <Suspense key={pathname} fallback={<p>Loading the page...</p>}>
          <Outlet />
        </Suspense>
      </main>
    </>
  );
}

function LazyDemo() {
  return (
    <DemoBrowser>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<h3>Home</h3>} />
          <Route path="/report" element={<ReportPage />} />
        </Route>
      </Routes>
    </DemoBrowser>
  );
}

export default LazyDemo;
```

<LiveDemo name="l90-1/LazyDemo" />

`<Suspense>` is **inside** the layout, so the menu stays visible while a page is loading. The second time, the page appears immediately.

### Why does `Suspense` need a `key`?

React Router changes the page in a **transition** (Lesson 78). In a transition, React keeps the old content on the screen until the new one is ready. So without the `key`, the user clicks on "Report", and for 800 ms **nothing** seems to happen.

`key={pathname}` makes a new `Suspense` for each page. A new one has no old content to keep, so it shows its fallback immediately.

| | The user sees | Good for |
| --- | --- | --- |
| Without `key` | The old page, then the new one | Pages that load very fast |
| With `key` | "Loading...", then the new page | Slow connections, large pages |

With the `key`, everything inside starts again when the path changes. So put it only around the outlet of the page, not around a layout with its own state.

In data mode, a route has its own property for this: `lazy`.

## 2. Focus after a page change

The demo above contains `usePageFocus`. Why?

When a browser loads a new page, a screen reader starts to read it from the top. In our app, no new page is loaded. The focus stays on the link, and a blind user hears **nothing**. They don't know that the page has changed.

The solution is to move the focus to the new content:

- `tabIndex={-1}` means: code may put the focus here, but the Tab key doesn't stop here.
- `lastPath` prevents a jump when the app starts, because the first page is announced by the browser.
- We compare only `pathname`. Changing a filter in the search parameters must not take the focus away from the field.

You see the outline around the content in the demo. In your app you can hide it with `main:focus { outline: none; }`, because `main` isn't something to click on.

## 3. The title of the tab

React 19 can render `<title>` in any component and moves it into the `<head>` of the page:

```tsx
function ProductPage({ product }: { product: Product }) {
  return (
    <>
      <title>{`${product.name} | My shop`}</title>
      <h1>{product.name}</h1>
    </>
  );
}
```

The content must be **one** text. So use a template string, not `{product.name} | My shop`. A good title helps with tabs, bookmarks and the history. Give each page one, and remove the `<title>` from `index.html`. If there are two, the browser shows only the first one.

## 4. The scroll position

You scroll down a long list and click on a product. With `BrowserRouter`, the new page starts at the old position, somewhere in the middle.

```tsx
// src/ScrollToTop.tsx
import { useEffect } from "react";
import { useLocation, useNavigationType } from "react-router";

function ScrollToTop() {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();

  useEffect(() => {
    if (navigationType !== "POP") window.scrollTo(0, 0);
  }, [pathname, navigationType]);

  return null;
}

export default ScrollToTop;
```

`"POP"` means that the user pressed Back or Forward. Then they expect the old position, and the browser usually restores it.

In data mode, write `<ScrollRestoration />` once in the layout. It does both, and remembers the position for each page.

## 5. The refresh that shows "404"

This surprises almost everyone. Everything works on your computer. You publish the app, open `/products`, press refresh, and see **Page not found** from the server.

```text
Click on a link:   React Router changes the address.      No request to the server ✅
Refresh:           The browser asks for /products.        There is no such file     ❌
```

There is only one file, `index.html`. The server must send it for **every** address of your app. This is called a **fallback**. Vite's development server does it for you, so you don't notice the problem at home.

| Server | What to do |
| --- | --- |
| Netlify | A file `public/_redirects` with the line `/* /index.html 200` |
| Vercel | `{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }` in `vercel.json` |
| Nginx | `try_files $uri $uri/ /index.html;` |
| Spring Boot | Forward unknown addresses without a file extension to `/index.html` |

`200` in the Netlify line means: send the file, but **don't change the address**. We publish an app in Module 15.

**If the app lives in a folder**, like `example.com/shop/`, tell the router and Vite:

```tsx
<BrowserRouter basename="/shop">
```

```ts
// vite.config.ts
export default defineConfig({ base: "/shop/", plugins: [react()] });
```

Your links stay the same: `to="/products"` leads to `/shop/products`.

## 6. A warning before unsaved work is lost

In **data mode**, `useBlocker` can stop a navigation:

```tsx
function EditPage() {
  const [isDirty, setIsDirty] = useState(false);
  const blocker = useBlocker(isDirty);

  return (
    <>
      <textarea onChange={() => setIsDirty(true)} />
      {blocker.state === "blocked" && (
        <div role="alertdialog" aria-label="Unsaved changes">
          <p>Leave without saving?</p>
          <button onClick={() => blocker.proceed()}>Leave</button>
          <button onClick={() => blocker.reset()}>Stay</button>
        </div>
      )}
    </>
  );
}
```

`Blocker` is a discriminated union (Lesson 37). `proceed` can be called only when the state is `"blocked"`, and TypeScript checks this for you.

It works for navigation **inside** the app. For closing the tab, the browser has its own event, `beforeunload`.

## 7. Paths in one place

In a large app, the same addresses appear in many files. If `/products` becomes `/shop/products`, you have to find them all. So collect them:

```ts
// src/paths.ts
export const paths = {
  home: "/",
  products: "/products",
  product: (id: number) => `/products/${id}`,
} as const;
```

```tsx
<Link to={paths.product(product.id)}>{product.name}</Link>
```

Now TypeScript finds a wrong name, and a forgotten id is an error too. For an app with five pages, you don't need this.

## 8. Testing pages with routes

A test has no address field, so `MemoryRouter` is perfect. Install the tools once:

```powershell
npm install --save-dev vitest jsdom @testing-library/react @testing-library/user-event
```

```tsx
// src/NotFound.test.tsx
// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { expect, it } from "vitest";

it("shows a message for an unknown address", () => {
  render(
    <MemoryRouter initialEntries={["/hello"]}>
      <Routes>
        <Route path="/" element={<p>Home</p>} />
        <Route path="*" element={<p>Page not found</p>} />
      </Routes>
    </MemoryRouter>,
  );

  expect(screen.getByText("Page not found")).toBeDefined();
});
```

Run it with `npx vitest run`. The line `@vitest-environment jsdom` gives the test an imitation of a browser page, because Node.js has none.

This is another reason to put `BrowserRouter` in `main.tsx` and not in `App`: the test can use the same `App` with another router.

## Checklist for an app with routes

1. An unknown address shows a "not found" page.
2. A refresh works on each page, also online.
3. The Back button does what the user expects.
4. Each page has its own title.
5. The focus and the scroll position are correct after a page change.
6. Large pages are loaded only when they are needed.

## Exercises

**Exercise 1.** Your app is on Netlify. The home page works, but a shared link to `/orders/5` shows a 404 page from Netlify. What is missing?

**Exercise 2.** Why does `usePageFocus` not react to changes in `location.search`?

**Exercise 3.** Where should `<Suspense>` be, if the menu must stay visible while a page is loading?

## Solutions

**Exercise 1.** The fallback: `public/_redirects` with `/* /index.html 200`.

**Exercise 2.** While the user changes a filter or types in a search field, the address changes too. If the focus moved each time, they couldn't continue to type.

**Exercise 3.** Inside the layout, around `<Outlet />`, with `key={pathname}`.
