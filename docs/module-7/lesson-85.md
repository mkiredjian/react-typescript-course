# Lesson 85: Nested routes and layouts

Module 7, Chapter 1. The goal is to share the header, the menu and other frames between pages without repeating them.

## What problem do they solve?

Most apps look like this: a frame that stays, and a content that changes. Sometimes there is a second frame inside the first one.

```text
┌───────────────────────────────┐
│ Header with menu              │  all pages
├──────────┬────────────────────┤
│ Settings │                    │
│ Profile  │  the current page  │  all settings pages
│ Password │                    │
└──────────┴────────────────────┘
```

Without nested routes, each page has to include its frame:

```tsx
function ProfilePage() {
  return (
    <MainLayout>
      <SettingsLayout>
        <h2>Profile</h2>
      </SettingsLayout>
    </MainLayout>
  );
}
```

You repeat this on each page. And worse: when the page changes, React removes the old frame and creates a new one, so its state is lost.

## The idea

You put routes **inside** other routes. The parent renders the frame, and an `<Outlet />` marks the place for the child.

```text
/settings/password

<MainLayout>          from path="/"
  <Outlet />  ──►  <SettingsLayout>      from path="settings"
                     <Outlet />  ──►  <PasswordPage />   from path="password"
```

<video controls preload="none" poster="/videos/lesson-85-demo-1.jpg" src="/videos/lesson-85-demo-1.mp4"></video>

## Example

```css
/* src/layout.css */
nav a {
  margin-right: 12px;
}

nav a.active {
  font-weight: 700;
  text-decoration: none;
}
```

```tsx
// src/LayoutDemo.tsx
import { useState } from "react";
import { NavLink, Outlet, Route, Routes } from "react-router";
import DemoBrowser from "./DemoBrowser";
import "./layout.css";

function MainLayout() {
  const [search, setSearch] = useState("");

  return (
    <>
      <header>
        <nav aria-label="Main">
          <NavLink to="/">Home</NavLink>
          <NavLink to="/settings">Settings</NavLink>
        </nav>
        <label>
          Search <input value={search} onChange={(event) => setSearch(event.target.value)} />
        </label>
      </header>
      <main className="card">
        <Outlet />
      </main>
    </>
  );
}

function SettingsLayout() {
  return (
    <>
      <h3>Settings</h3>
      <nav aria-label="Settings">
        <NavLink to="." end>
          Profile
        </NavLink>
        <NavLink to="password">Password</NavLink>
      </nav>
      <Outlet />
    </>
  );
}

function LayoutDemo() {
  return (
    <DemoBrowser>
      <Routes>
        <Route path="/" element={<MainLayout />}>
          <Route index element={<p>Welcome!</p>} />
          <Route path="settings" element={<SettingsLayout />}>
            <Route index element={<p>Your name: Anna</p>} />
            <Route path="password" element={<p>Change your password here.</p>} />
          </Route>
          <Route path="*" element={<p>Page not found</p>} />
        </Route>
      </Routes>
    </DemoBrowser>
  );
}

export default LayoutDemo;
```

<LiveDemo name="l85-1/LayoutDemo" />

**Try this:** write something into the search field, then change the page. The text stays, because `MainLayout` is never removed.

**The new parts:**

| Part | Meaning |
| --- | --- |
| `<Outlet />` | "Render the matching child route here" |
| `path="settings"` inside `path="/"` | The paths are joined: `/settings` |
| `index` | The child for the address of the parent itself. It has no `path` |
| `path="*"` inside the layout | The "not found" page also has the header |

### What is an index route?

At `/settings`, `SettingsLayout` matches. But what belongs into its outlet? None of the child paths match, so the outlet would be empty. The **index route** is the answer: "if no child is chosen, show this". It is like `index.html` in a folder.

## Relative links

Inside `SettingsLayout` we wrote `to="password"`, without `/`:

| Link inside the route `settings` | Leads to |
| --- | --- |
| `to="/password"` | `/password` (absolute, from the start) |
| `to="password"` | `/settings/password` |
| `to="."` | `/settings` |
| `to=".."` | `/`, the parent **route** |

Notice the last one: `..` goes up one level in the **routes**, not always one part of the address. For a route with `path="products/:id/edit"`, `..` leaves all three parts at once. With `<Link to=".." relative="path">` it removes only one part.

**A simple rule:** absolute links in the main menu, relative links inside an area that could move.

## Layout routes without a path

A frame doesn't need an address of its own. Leave out `path`:

```tsx
<Routes>
  <Route element={<PublicLayout />}>
    <Route path="/" element={<HomePage />} />
    <Route path="/login" element={<LoginPage />} />
  </Route>
  <Route element={<AdminLayout />}>
    <Route path="/users" element={<UsersPage />} />
    <Route path="/orders" element={<OrdersPage />} />
  </Route>
</Routes>
```

Two groups, two frames, and the addresses stay short. In Lesson 88 we use the same idea to protect pages.

The opposite also exists: a route with a `path`, but without an `element`. It only adds its path to the children:

```tsx
<Route path="products">
  <Route index element={<ProductsPage />} />
  <Route path="new" element={<NewProductPage />} />
</Route>
```

## Sending data to the child

An outlet can carry a value. For TypeScript, write a small hook next to the layout:

```tsx
// src/ProjectLayout.tsx
import { Outlet, useOutletContext } from "react-router";

type Project = { id: string; name: string };

function ProjectLayout() {
  const project: Project = { id: "p1", name: "New website" };
  return (
    <>
      <h3>{project.name}</h3>
      <Outlet context={project} />
    </>
  );
}

export function useProject() {
  return useOutletContext<Project>();
}

export default ProjectLayout;
```

The child calls `useProject()`. The type in `useOutletContext<Project>()` is only a promise from you: TypeScript can't check that the parent really sends a `Project`.

Use it for data that belongs to the layout. For everything else, a normal context (Lesson 65) is clearer.

## Common mistakes

| Mistake | What you see | Fix |
| --- | --- | --- |
| `<Outlet />` is missing | The frame, but never the page | Add it to the layout |
| No index route | An empty area at the parent address | Add `<Route index ...>` |
| `path="/password"` inside `settings` | An error: an absolute child path must start with the path of its parent | `path="password"` |
| `<MainLayout>` inside each page | Repeated code, lost state | One layout route |

## Exercises

**Exercise 1.** Write the routes: `/products` shows a list, `/products/new` shows a form. Both have the heading "Shop" from `ShopLayout`.

**Exercise 2.** What does the user see at `/settings/language` in the demo above? Why?

**Exercise 3.** In `SettingsLayout`, somebody writes `<NavLink to="/password">`. What happens on a click?

## Solutions

**Exercise 1.**

```tsx
function ShopLayout() {
  return (
    <>
      <h2>Shop</h2>
      <Outlet />
    </>
  );
}

<Route path="/products" element={<ShopLayout />}>
  <Route index element={<ProductsPage />} />
  <Route path="new" element={<NewProductPage />} />
</Route>
```

**Exercise 2.** "Page not found", inside the main layout. No child of `settings` matches `language`, so the `*` route of `MainLayout` is used.

**Exercise 3.** The address becomes `/password`, which doesn't exist. The user sees "Page not found".

## Chapter 1 review

**Key takeaways**

- The address decides what the user sees. That makes Back, refresh and sharing work.
- Use links for navigation. Use `useNavigate` only when something has finished.
- Nested routes describe frames, and `Outlet` is the place for the content.

**Terminology**

| Term | Meaning |
| --- | --- |
| Route | A connection between a path and a component |
| Single-page application | One HTML file, and JavaScript changes the content |
| Layout route | A route that renders a frame with an `Outlet` |
| Index route | The child that is shown at the address of its parent |
| History | The list of visited addresses in this tab |

**Knowledge assessment**

1. Why is `<Link>` better than `<a href>` inside your app?
2. What does `replace` change?
3. What do you see if a layout has no `<Outlet />`?
4. How do you give two pages a common frame without changing their addresses?

::: details Show the answers
1. The page isn't loaded again, so the app stays fast and keeps its state.
2. The current address in the history is replaced. The Back button skips it.
3. Only the frame. The child is matched, but it has no place.
4. With a layout route without `path`.
:::
