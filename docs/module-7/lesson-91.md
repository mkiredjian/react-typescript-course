# Lesson 91: Mini-project, a course platform with routes

Module 7, Chapter 3. The goal is to use everything from this module in one small app.

## What we build

A platform for online courses. Try the finished app first:

<LiveDemo name="l91-1/CourseDemo" />

**Requirements**

1. Everybody can see all courses, filter them by level, and open a course.
2. The filter is in the address.
3. Unknown courses and unknown addresses show a helpful message.
4. "My courses" needs a login. After the login, the user arrives where they wanted to go.
5. The menu shows the current page.

## Plan

**First the addresses.** They are the best start for the plan of an app, because each one is a promise to the user:

| Address | Page | Who |
| --- | --- | --- |
| `/` | Redirect to `/courses` | Everybody |
| `/courses?level=beginner` | List with a filter | Everybody |
| `/courses/:slug` | One course | Everybody |
| `/my-courses` | Courses of the user | After the login |
| `/login` | Login | Everybody |
| `*` | Not found | Everybody |

A **slug** is a readable name in an address: `/courses/react-basics` instead of `/courses/2`.

**Then the tree:**

```text
AuthProvider
└── Routes
    └── Layout                 header, menu, <Outlet />
        ├── index              → /courses
        ├── CoursesPage
        ├── CoursePage
        ├── LoginPage
        ├── RequireAuth
        │   └── MyCoursesPage
        └── NotFoundPage
```

**Then the files.** Each page has its own file, and `App.tsx` contains only the routes.

## Step 1: the data

```ts
// src/courses.ts
export const levels = ["beginner", "advanced"] as const;
export type Level = (typeof levels)[number];

export type Course = { slug: string; title: string; level: Level; hours: number };

export const courses: Course[] = [
  { slug: "html-css", title: "HTML and CSS", level: "beginner", hours: 8 },
  { slug: "react-basics", title: "React basics", level: "beginner", hours: 12 },
  { slug: "react-router", title: "React Router", level: "advanced", hours: 6 },
  { slug: "testing", title: "Testing React apps", level: "advanced", hours: 10 },
];

export function parseLevel(text: string | null): Level | null {
  return levels.find((level) => level === text) ?? null;
}
```

`parseLevel` changes any text into a `Level` or `null`, without `as`. `find` returns one of our own values, so TypeScript knows the exact type.

## Step 2: the user

The same idea as in Lesson 88, without roles:

```ts
// src/auth.ts
import { createContext, use } from "react";

export type Auth = {
  userName: string | null;
  login: (name: string) => void;
  logout: () => void;
};

export const AuthContext = createContext<Auth | null>(null);

export function useAuth(): Auth {
  const auth = use(AuthContext);
  if (!auth) throw new Error("useAuth needs an AuthProvider");
  return auth;
}
```

```tsx
// src/AuthProvider.tsx
import { useState } from "react";
import type { ReactNode } from "react";
import { AuthContext } from "./auth";

function AuthProvider({ children }: { children: ReactNode }) {
  const [userName, setUserName] = useState<string | null>(null);

  return (
    <AuthContext value={{ userName, login: setUserName, logout: () => setUserName(null) }}>
      {children}
    </AuthContext>
  );
}

export default AuthProvider;
```

```tsx
// src/RequireAuth.tsx
import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "./auth";

function RequireAuth() {
  const { userName } = useAuth();
  const location = useLocation();

  if (userName === null) {
    return (
      <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
    );
  }
  return <Outlet />;
}

export default RequireAuth;
```

## Step 3: the layout

```css
/* src/app.css */
.menu a {
  margin-right: 12px;
}

.menu a.active {
  font-weight: 700;
  text-decoration: none;
}
```

```tsx
// src/Layout.tsx
import { NavLink, Outlet } from "react-router";
import { useAuth } from "./auth";
import "./app.css";

function Layout() {
  const { userName, logout } = useAuth();

  return (
    <>
      <header className="row">
        <nav className="menu" aria-label="Main">
          <NavLink to="/courses">Courses</NavLink>
          <NavLink to="/my-courses">My courses</NavLink>
        </nav>
        {userName ? (
          <button onClick={logout}>Log out {userName}</button>
        ) : (
          <NavLink to="/login">Login</NavLink>
        )}
      </header>
      <main>
        <Outlet />
      </main>
    </>
  );
}

export default Layout;
```

"Courses" has no `end`. So it stays active on `/courses/react-basics`, which is what we want here: the user is still in the area "Courses".

## Step 4: the list with a filter

```tsx
// src/CoursesPage.tsx
import { Link, useSearchParams } from "react-router";
import { courses, levels, parseLevel } from "./courses";

function CoursesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const level = parseLevel(searchParams.get("level"));
  const visible = courses.filter((course) => level === null || course.level === level);

  return (
    <>
      <h3>Courses</h3>
      <button aria-pressed={level === null} onClick={() => setSearchParams({})}>
        all
      </button>
      {levels.map((item) => (
        <button
          key={item}
          aria-pressed={level === item}
          onClick={() => setSearchParams({ level: item })}
        >
          {item}
        </button>
      ))}
      <ul>
        {visible.map((course) => (
          <li key={course.slug}>
            <Link to={course.slug} state={{ search: searchParams.toString() }}>
              {course.title}
            </Link>{" "}
            ({course.hours} h)
          </li>
        ))}
      </ul>
    </>
  );
}

export default CoursesPage;
```

- `to={course.slug}` is a relative link. On `/courses` it leads to `/courses/react-basics`.
- `state` remembers the current filter, so that the next page can link back to it.

## Step 5: one course

```tsx
// src/CoursePage.tsx
import { Link, useLocation, useParams } from "react-router";
import { courses } from "./courses";

function CoursePage() {
  const { slug } = useParams();
  const location = useLocation();
  const search: unknown = location.state?.search;
  const backTo = { pathname: "/courses", search: typeof search === "string" ? search : "" };

  const course = courses.find((item) => item.slug === slug);

  return (
    <>
      {course ? (
        <article className="card">
          <h3>{course.title}</h3>
          <p>
            Level: {course.level}, {course.hours} hours
          </p>
        </article>
      ) : (
        <p role="alert">We don't have a course with the name "{slug}".</p>
      )}
      <Link to={backTo}>Back to the courses</Link>
    </>
  );
}

export default CoursePage;
```

`to` also accepts an object. If the user opens the course directly, there is no state, and the link simply leads to all courses. So the state is only an **extra**. The page works without it.

## Step 6: login and "My courses"

```tsx
// src/LoginPage.tsx
import type { SubmitEvent } from "react";
import { Navigate, useLocation } from "react-router";
import { useAuth } from "./auth";

function LoginPage() {
  const { userName, login } = useAuth();
  const location = useLocation();
  const from: unknown = location.state?.from;

  if (userName !== null) {
    return <Navigate to={typeof from === "string" ? from : "/courses"} replace />;
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = String(new FormData(event.currentTarget).get("name")).trim();
    if (name !== "") login(name);
  }

  return (
    <form onSubmit={handleSubmit}>
      <h3>Login</h3>
      <label>
        Your name <input name="name" required />
      </label>
      <button>Log in</button>
    </form>
  );
}

export default LoginPage;
```

```tsx
// src/MyCoursesPage.tsx
import { Link } from "react-router";
import { useAuth } from "./auth";

function MyCoursesPage() {
  const { userName } = useAuth();
  return (
    <>
      <h3>Courses of {userName}</h3>
      <p>
        You are learning <Link to="/courses/react-router">React Router</Link>.
      </p>
    </>
  );
}

export default MyCoursesPage;
```

## Step 7: put the routes together

```tsx
// src/App.tsx
import { Link, Navigate, Route, Routes } from "react-router";
import AuthProvider from "./AuthProvider";
import CoursePage from "./CoursePage";
import CoursesPage from "./CoursesPage";
import Layout from "./Layout";
import LoginPage from "./LoginPage";
import MyCoursesPage from "./MyCoursesPage";
import RequireAuth from "./RequireAuth";

function NotFoundPage() {
  return (
    <p role="alert">
      This page doesn't exist. <Link to="/courses">See all courses</Link>
    </p>
  );
}

function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/courses" replace />} />
          <Route path="courses" element={<CoursesPage />} />
          <Route path="courses/:slug" element={<CoursePage />} />
          <Route path="login" element={<LoginPage />} />
          <Route element={<RequireAuth />}>
            <Route path="my-courses" element={<MyCoursesPage />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </AuthProvider>
  );
}

export default App;
```

This file is a table of contents for the whole app. A new developer can read it and know all pages in one minute.

In your project, `main.tsx` renders `<BrowserRouter><App /></BrowserRouter>`. The demo on this page uses the small browser from Lesson 83:

```tsx
// src/CourseDemo.tsx
import App from "./App";
import DemoBrowser from "./DemoBrowser";

function CourseDemo() {
  return (
    <DemoBrowser>
      <App />
    </DemoBrowser>
  );
}

export default CourseDemo;
```

## Step 8: test the way of a user

```tsx
// src/App.test.tsx
// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { afterEach, expect, it } from "vitest";
import App from "./App";

function openApp(address: string) {
  render(
    <MemoryRouter initialEntries={[address]}>
      <App />
    </MemoryRouter>,
  );
}

afterEach(cleanup);

it("shows only the courses of the level in the address", () => {
  openApp("/courses?level=advanced");

  expect(screen.getByRole("link", { name: "React Router" })).toBeDefined();
  expect(screen.queryByRole("link", { name: "React basics" })).toBeNull();
});

it("ignores a wrong level", () => {
  openApp("/courses?level=banana");

  expect(screen.getAllByRole("listitem")).toHaveLength(4);
});

it("returns to the protected page after the login", async () => {
  const user = userEvent.setup();
  openApp("/my-courses");

  await user.type(screen.getByLabelText("Your name"), "Anna");
  await user.click(screen.getByRole("button", { name: "Log in" }));

  expect(screen.getByRole("heading", { name: "Courses of Anna" })).toBeDefined();
});

it("shows a message for an unknown course", () => {
  openApp("/courses/cooking");

  expect(screen.getByRole("alert").textContent).toContain("cooking");
});
```

The tools are installed in Lesson 90. Each test starts at an address, like a real user with a link. Module 12 explains the testing tools in detail.

## Improvements

1. **Easy:** give each page a `<title>`.
2. **Easy:** add a search field with `?q=`. It must work together with the level.
3. **Medium:** add nested routes to a course: `/courses/:slug` shows the description, and `/courses/:slug/reviews` shows reviews. Both have the title of the course above.
4. **Medium:** load `MyCoursesPage` with `lazy`.
5. **Difficult:** write the app in data mode, with loaders and a middleware for the login.

::: details A hint for number 2
Copy the old parameters before you change one (Lesson 87). The buttons for the level now delete `q`, so they need the same change. Use `defaultValue` for the search field.
:::

## Chapter 3 review

**Key takeaways**

- In data mode, the router loads the data before it shows the page.
- A single-page application needs a fallback to `index.html` on the server.
- Think of title, focus and scroll position. The browser doesn't do this for you any more.
- Start the plan of an app with its addresses.

**Terminology**

| Term | Meaning |
| --- | --- |
| Loader | A function that loads the data of a route |
| Action | A function that handles a sent form |
| Middleware | Code that runs before the loaders, for example a check of the login |
| Fallback | The server sends `index.html` for all addresses of the app |
| Slug | A readable name in an address |

**Knowledge assessment**

1. Why can't you use a hook in a loader?
2. Everything works, but a refresh on `/courses` shows a 404 page. What is wrong?
3. Why is `BrowserRouter` in `main.tsx` and not in `App`?
4. What does the router do after an action has finished?

::: details Show the answers
1. A loader runs outside of React, before the component exists.
2. The server has no fallback to `index.html`.
3. Tests (and demos) can use `App` with a `MemoryRouter`.
4. It calls the loaders of the page again, so the data is up to date.
:::

## Module 7 is complete

Your apps now have real pages, links that can be shared, and protected areas. The data still comes from small lists in the code. Module 8 changes that: you load real data from an API, with Fetch, Axios and TanStack Query.
