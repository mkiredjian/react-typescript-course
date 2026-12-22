# Lesson 88: Protected routes and login

Module 7, Chapter 2. The goal is to show some pages only to users who are logged in, and to bring them back to the right place after the login.

## The plan

```text
User opens /account
        │
   logged in? ── yes ──►  AccountPage
        │
        no
        ▼
   /login   (remembers "/account")
        │
   login works
        ▼
   /account
```

We need three parts: a place that knows the user, a route that checks, and a login page that sends the user back.

## Part 1: who is logged in?

The whole app needs this information, so we use a context (Lesson 65):

```ts
// src/auth.ts
import { createContext, use } from "react";

export type User = { name: string; role: "customer" | "admin" };

export type Auth = {
  user: User | null;
  login: (user: User) => void;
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
import type { User } from "./auth";

function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);

  return (
    <AuthContext value={{ user, login: setUser, logout: () => setUser(null) }}>
      {children}
    </AuthContext>
  );
}

export default AuthProvider;
```

A real `login` sends the password to a server and receives the user. That is part of Module 8. Here we only look at the routes.

## Part 2: the route that checks

```tsx
// src/RequireAuth.tsx
import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "./auth";
import type { User } from "./auth";

function RequireAuth({ role }: { role?: User["role"] }) {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    const from = location.pathname + location.search;
    return <Navigate to="/login" replace state={{ from }} />;
  }

  if (role && user.role !== role) {
    return <p role="alert">You don't have access to this page.</p>;
  }

  return <Outlet />;
}

export default RequireAuth;
```

It is a layout route without a path (Lesson 85). But instead of a frame, it gives an **answer**: go to the login, show a message, or show the child.

- `state={{ from }}` remembers the page that the user wanted.
- `replace` removes the protected address from the history. Without it, Back would open `/account`, which sends the user to `/login` again. They would be caught.
- With a wrong role we don't redirect to the login. The user **is** logged in, so another login doesn't help. This is the difference between the status codes 401 and 403.

## Part 3: the login page and the routes

```tsx
// src/LoginPage.tsx
import { Navigate, useLocation } from "react-router";
import { useAuth } from "./auth";

function LoginPage() {
  const { user, login } = useAuth();
  const location = useLocation();
  const from: unknown = location.state?.from;
  const target = typeof from === "string" ? from : "/";

  if (user) return <Navigate to={target} replace />;

  return (
    <>
      <h3>Login</h3>
      <p className="hint">After the login you go to: {target}</p>
      <button onClick={() => login({ name: "Anna", role: "customer" })}>
        Log in as Anna (customer)
      </button>
      <button onClick={() => login({ name: "Ben", role: "admin" })}>
        Log in as Ben (admin)
      </button>
    </>
  );
}

export default LoginPage;
```

```tsx
// src/AuthDemo.tsx
import { Link, Outlet, Route, Routes } from "react-router";
import AuthProvider from "./AuthProvider";
import DemoBrowser from "./DemoBrowser";
import LoginPage from "./LoginPage";
import RequireAuth from "./RequireAuth";
import { useAuth } from "./auth";

function Layout() {
  const { user, logout } = useAuth();
  return (
    <>
      <nav>
        <Link to="/">Home</Link> <Link to="/account?tab=orders">My orders</Link>{" "}
        <Link to="/admin">Admin</Link>{" "}
        {user ? (
          <button onClick={logout}>Log out {user.name}</button>
        ) : (
          <Link to="/login">Login</Link>
        )}
      </nav>
      <Outlet />
    </>
  );
}

function AuthDemo() {
  return (
    <AuthProvider>
      <DemoBrowser>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<p>Everybody can read this.</p>} />
            <Route path="/login" element={<LoginPage />} />

            <Route element={<RequireAuth />}>
              <Route path="/account" element={<p>Your orders</p>} />
            </Route>

            <Route element={<RequireAuth role="admin" />}>
              <Route path="/admin" element={<p>All users of the shop</p>} />
            </Route>
          </Route>
        </Routes>
      </DemoBrowser>
    </AuthProvider>
  );
}

export default AuthDemo;
```

<LiveDemo name="l88-1/AuthDemo" />

**Try these steps:**

1. Click on "My orders". You arrive at `/login`.
2. Log in as Anna. You arrive at `/account?tab=orders`, the page you wanted.
3. Click on "Admin". Anna sees a message.
4. Log out while you are on "My orders". You are sent to the login automatically, because `RequireAuth` renders again.

### Why no `navigate` in the click handler?

`LoginPage` only calls `login`. Then `user` changes, the page renders again, and `<Navigate>` does the rest. This has a second advantage: a user who is already logged in and opens `/login` is also sent away.

## This does not protect your data

**The most important part of this lesson:** everything in the browser can be changed by the user. They can read all your JavaScript, change the state with React DevTools, and send requests without your app.

| | Protected route in React | Check on the server |
| --- | --- | --- |
| Purpose | A good experience | Security |
| Can the user avoid it? | **Yes** | No, if it is done correctly |
| Needed? | Yes | **Always** |

So the server must check **each request**, with Spring Security for example. The React route only prevents that people see an empty page with errors. And never write secrets into the frontend code, not even in a protected page.

## After a refresh

The state is empty after a refresh, although the user may have a valid session. Usually the app asks the server first: "who am I?" During this time, we don't know the answer yet. So there are **three** states, not two:

```tsx
type AuthState =
  | { status: "checking" }
  | { status: "guest" }
  | { status: "loggedIn"; user: User };

function RequireAuth() {
  const auth = useAuthState();

  if (auth.status === "checking") return <p>Loading...</p>;
  if (auth.status === "guest") return <Navigate to="/login" replace />;
  return <Outlet />;
}
```

If you forget "checking", a logged-in user sees the login page for a moment after each refresh. We build the complete version in Module 8.

## A target in the address

Some apps remember the page in the address: `/login?next=/account`. Then an attacker can send a link like `/login?next=https://evil.example`. After a real login, your site would lead the user to a wrong page that looks like yours. This is called an **open redirect**.

So accept only addresses inside your app:

```ts
// src/safePath.ts
export function safePath(text: string | null): string {
  const ownSite = window.location.origin;
  if (text === null || !URL.canParse(text, ownSite)) return "/";

  const url = new URL(text, ownSite);
  const isOwnPage = url.origin === ownSite && !url.pathname.startsWith("//");
  return isOwnPage ? url.pathname + url.search : "/";
}
```

- `new URL` with a second argument calculates the complete address, exactly as the browser does. If the result belongs to another site, we use the home page.
- `URL.canParse` says no to text that isn't an address at all.
- The check for `//` is needed, because a browser reads `//evil.example` as another website. A tricky text like `/.//evil.example` would become exactly that.

With `state`, as in our demo, a link can't contain a target, so the problem doesn't exist. If you can avoid a risk completely, that is better than checking for it.

## Common mistakes

| Mistake | Result | Fix |
| --- | --- | --- |
| No `replace` | The Back button doesn't work | `replace` on both redirects |
| The check is repeated in each page | One is forgotten | One route around all of them |
| `/login` is inside `RequireAuth` | An endless circle of redirects | Keep the login outside |
| Only the menu link is hidden | The address still works | Protect the route too |
| Trusting the frontend | Data can be stolen | Check on the server |

## Exercises

**Exercise 1.** A page `/reports` is for all users who are logged in, and `/reports/salaries` only for admins. Write the routes.

**Exercise 2.** Write `RequireGuest`: only users who are **not** logged in see the page (for example `/register`). Others go to `/`.

**Exercise 3.** A colleague says: "We don't need a check on the server, because the button is only visible for admins." What do you answer?

## Solutions

**Exercise 1.**

```tsx
<Route element={<RequireAuth />}>
  <Route path="/reports" element={<ReportsPage />} />
</Route>
<Route element={<RequireAuth role="admin" />}>
  <Route path="/reports/salaries" element={<SalariesPage />} />
</Route>
```

**Exercise 2.**

```tsx
function RequireGuest() {
  const { user } = useAuth();
  return user ? <Navigate to="/" replace /> : <Outlet />;
}
```

**Exercise 3.** The button is only decoration. Anyone can send the same request with the browser tools or with `curl`. The server must check the role each time.

## Chapter 2 review

**Key takeaways**

- The path says **what** the user sees, and the search parameters say **how**.
- Values from the address are text from outside. Convert and check them.
- The component stays when only a parameter changes. Use `key` if its state should start again.
- Protected routes are for the experience. Security happens on the server.

**Terminology**

| Term | Meaning |
| --- | --- |
| URL parameter | A placeholder in the path, `:productId` |
| Search parameter | A value after `?`, for example `sort=price` |
| Protected route | A route that checks something before it shows the page |
| Redirect | Sending the user to another address automatically |
| Open redirect | A security problem: a link on your site leads to a foreign page |

**Knowledge assessment**

1. What is the type of a value from `useParams`, and why?
2. Where do you keep the sorting of a table?
3. Why does the login use `replace`?
4. A user goes from `/users/1` to `/users/2`, and an old text is still in a field. Why?

::: details Show the answers
1. `string | undefined`. Addresses are text, and TypeScript doesn't know in which route the component is used.
2. In the search parameters, so that refresh, Back and sharing work.
3. So that the Back button doesn't lead to the login page or the protected page again.
4. It is the same route and the same component, so React keeps the state. Use `key={userId}`.
:::
