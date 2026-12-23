# Lesson 164: Project 4, login, roles and the frame

Module 14, Project 4. The goal is to protect the whole app, and to show each person only what they may do.

<DemoFrame name="l164-1/AuthDemo" sizes fixedHeight minHeight="640" />

Log in as `carla@example.com`, `ben@example.com` or `anna@example.com` with the password `demo`. Look at the menu, and try "Log out".

## 1. Who may do what?

```ts
// src/features/users/user.ts
import { z } from "zod";

export const roles = ["admin", "editor", "viewer"] as const;
export type Role = (typeof roles)[number];

export const userSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  role: z.enum(roles),
});
export type User = z.infer<typeof userSchema>;

export type Permission = "customers:write" | "customers:delete" | "team:manage";

const permissions: Record<Role, readonly Permission[]> = {
  admin: ["customers:write", "customers:delete", "team:manage"],
  editor: ["customers:write"],
  viewer: [],
};

export function can(user: User, permission: Permission): boolean {
  return permissions[user.role].includes(permission);
}
```

The components never ask "Is it an admin?", but "**May** this user delete customers?". If editors may delete from tomorrow, you change one line here. With `user.role === "admin"` in fifteen components, you would have to search for all of them. In Spring Security, it is the difference between `hasRole` and `hasAuthority`.

`Record<Role, ...>` makes sure that a new role can't be forgotten in this list.

## 2. The user is server data

Where do we save the logged-in user? Not in a store. The server knows it, so it is a query like any other:

```ts
// src/features/users/usersApi.ts
import { z } from "zod";
import { ApiError, nothing, request } from "../../lib/http";
import { userSchema } from "./user";
import type { Role } from "./user";

/** null means: nobody is logged in. This is a normal answer, not an error. */
export async function fetchMe() {
  try {
    return await request(userSchema, "/me");
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

export const login = (input: { email: string; password: string }) =>
  request(userSchema, "/login", { method: "POST", body: input });

export const logout = () => request(nothing, "/logout", { method: "POST" });

export const fetchTeam = () => request(z.array(userSchema), "/users");

export const changeRole = ({ id, role }: { id: string; role: Role }) =>
  request(userSchema, `/users/${encodeURIComponent(id)}`, { method: "PATCH", body: { role } });
```

```ts
// src/features/users/useAuth.ts
import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchMe, login, logout } from "./usersApi";

export const meQuery = queryOptions({
  queryKey: ["me"],
  queryFn: fetchMe,
  staleTime: Infinity,
});

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: login,
    onSuccess: (user) => queryClient.setQueryData(meQuery.queryKey, user),
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: logout,
    onSuccess: () => {
      queryClient.setQueryData(meQuery.queryKey, null);
      // Nobody may find the data of the last user in the cache
      queryClient.removeQueries({ predicate: ({ queryKey }) => queryKey[0] !== "me" });
    },
  });
}
```

After a reload, the memory is empty, but the browser still has the cookie. So `fetchMe` finds the user again. That is why we don't need `localStorage`.

## 3. What if the session ends?

After some hours, the server answers every request with 401. We don't want to check this in each component. There is one place for it:

```ts
// src/app/queryClient.ts
import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { meQuery } from "../features/users";
import { ApiError } from "../lib/http";

export function createQueryClient() {
  function handleError(error: Error) {
    if (error instanceof ApiError && error.status === 401 && queryClient.getQueryData(["me"])) {
      queryClient.setQueryData(meQuery.queryKey, null);
    }
  }

  const queryClient = new QueryClient({
    queryCache: new QueryCache({ onError: handleError }),
    mutationCache: new MutationCache({ onError: handleError }),
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: (count, error) => count < 2 && !(error instanceof ApiError && error.status < 500),
      },
    },
  });
  return queryClient;
}
```

As soon as **any** request reports 401, the user becomes `null`. The guard in the next section notices it and shows the login page. After the login, the user comes back to the same page.

The part `getQueryData(["me"])` is for the login itself: a wrong password is also a 401, but nobody was logged in then.

## 4. The guard

```tsx
// src/features/users/RequireUser.tsx
import { createContext, use } from "react";
import { useQuery } from "@tanstack/react-query";
import { Navigate, Outlet, useLocation } from "react-router";
import Button from "../../ui/Button";
import { meQuery } from "./useAuth";
import { can } from "./user";
import type { Permission, User } from "./user";

const UserContext = createContext<User | null>(null);

/** Everything below this route has a user. */
export function RequireUser() {
  const { data: user, isError, refetch } = useQuery(meQuery);
  const location = useLocation();

  if (isError) {
    return (
      <div role="alert" className="p-6">
        <p className="mb-3">The server can't be reached.</p>
        <Button onClick={() => refetch()}>Try again</Button>
      </div>
    );
  }
  if (user === undefined) return <p className="p-6">Loading...</p>;
  if (user === null) return <Navigate to="/login" replace state={{ from: location }} />;

  return (
    <UserContext value={user}>
      <Outlet />
    </UserContext>
  );
}

// oxlint-disable-next-line react/only-export-components -- belongs to RequireUser
export function useUser(): User {
  const user = use(UserContext);
  if (!user) throw new Error("useUser needs <RequireUser>");
  return user;
}

export function RequirePermission({ permission }: { permission: Permission }) {
  if (can(useUser(), permission)) return <Outlet />;
  return <p role="alert">You have no access to this page. Please ask an admin.</p>;
}
```

1. **Three states of `user`:** `undefined` means "we don't know yet", `null` means "nobody", and otherwise there is a user. If you mix up the first two, the login page flickers after each reload.
2. **`useUser()` returns `User`, never `null`.** Inside the protected area, no component has to check it again. TypeScript knows it too.
3. **`state={{ from: location }}`** remembers the page, for after the login (Lesson 88).

## 5. The login page

```tsx
// src/features/users/LoginPage.tsx
import type { SubmitEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { Navigate, useLocation } from "react-router";
import { getErrorText } from "../../lib/http";
import Button from "../../ui/Button";
import Field from "../../ui/Field";
import { meQuery, useLogin } from "./useAuth";

function LoginPage() {
  const { data: user } = useQuery(meQuery);
  const login = useLogin();
  const location = useLocation();

  if (user) return <Navigate to={location.state?.from ?? "/"} replace />;

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    login.mutate({ email: String(data.get("email")), password: String(data.get("password")) });
  }

  return (
    <main className="mx-auto max-w-sm p-6">
      <h1 className="mb-6 text-2xl font-bold">Log in</h1>
      <form onSubmit={handleSubmit} className="grid gap-4">
        <Field label="Email">
          {(control) => (
            <input {...control} name="email" type="email" autoComplete="username" required />
          )}
        </Field>
        <Field label="Password">
          {(control) => (
            <input
              {...control}
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
          )}
        </Field>
        <Button type="submit" variant="primary" disabled={login.isPending}>
          {login.isPending ? "Please wait..." : "Log in"}
        </Button>
        {login.isError && (
          <p role="alert" className="text-red-700">
            {getErrorText(login.error)}
          </p>
        )}
      </form>
    </main>
  );
}

export default LoginPage;
```

There is no `navigate(...)` after the login. `useLogin` saves the user, the page renders again, and `if (user)` leads to the right place. This also works if somebody who is already logged in opens `/login`.

### Logging out

```tsx
// src/features/users/LogoutPage.tsx
import { useEffect } from "react";
import { Link, Navigate } from "react-router";
import { useLogout } from "./useAuth";

function LogoutPage() {
  const { mutate: logout, isSuccess, isError } = useLogout();

  useEffect(() => {
    logout();
  }, [logout]);

  if (isSuccess) return <Navigate to="/login" replace />;
  if (!isError) return <p className="p-6">Logging out...</p>;

  return (
    <p role="alert" className="p-6">
      You are still logged in, because the server can't be reached. <Link to="/">Back</Link>
    </p>
  );
}

export default LogoutPage;
```

Why is this a page, and not simply a button with `logout.mutate()`? I had the button first, and there was a bug: Anna logs out on `/customers`. At this moment, the guard sees "nobody is logged in", and remembers `/customers` for later. Then Ben logs in at the same computer, and lands on Anna's last page. After a session that has **ended**, this is wanted. After a conscious logout, it isn't. The page `/logout` is outside of the guard, so nothing is remembered.

The error message is important too: if the logout fails, the user must know it. Otherwise they leave the computer, and the session is still open.

```ts
// src/features/users/index.ts
export { default as LoginPage } from "./LoginPage";
export { default as LogoutPage } from "./LogoutPage";
export { RequirePermission, RequireUser, useUser } from "./RequireUser";
export { meQuery } from "./useAuth";
export { can } from "./user";
```

## 6. The frame

```tsx
// src/app/Layout.tsx
import { Link, NavLink, Outlet } from "react-router";
import { can, useUser } from "../features/users";
import Toaster from "../ui/Toaster";

const linkStyles =
  "rounded-lg px-3 py-2 font-medium hover:bg-slate-200 aria-[current=page]:bg-brand aria-[current=page]:text-white";

function Layout() {
  const user = useUser();

  return (
    <div className="md:grid md:min-h-screen md:grid-cols-[14rem_1fr]">
      <header className="border-b border-line bg-white p-4 md:border-r md:border-b-0">
        <p className="mb-3 text-lg font-bold">Net Admin</p>
        <nav aria-label="Main menu" className="flex flex-wrap gap-1 md:flex-col">
          <NavLink to="/" end className={linkStyles}>
            Overview
          </NavLink>
          <NavLink to="/customers" className={linkStyles}>
            Customers
          </NavLink>
          {can(user, "team:manage") && (
            <NavLink to="/team" className={linkStyles}>
              Team
            </NavLink>
          )}
        </nav>
        <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-4 md:block">
          <p className="text-sm text-ink-soft md:mb-2">
            {user.name}
            <br />
            {user.role}
          </p>
          <Link to="/logout" className="font-medium underline">
            Log out
          </Link>
        </div>
      </header>
      <main className="min-w-0 p-4 md:p-8">
        <Outlet />
      </main>
      <Toaster />
    </div>
  );
}

export default Layout;
```

- On a phone, the menu is at the top, and on a large screen on the left (`md:`).
- **`min-w-0`** is important for later: without it, a wide table would push the whole page to the side.

```tsx
// src/app/App.tsx
import { Route, Routes } from "react-router";
import { LoginPage, LogoutPage, RequirePermission, RequireUser } from "../features/users";
import Layout from "./Layout";

function App() {
  return (
    <Routes>
      <Route path="login" element={<LoginPage />} />
      <Route path="logout" element={<LogoutPage />} />
      <Route element={<RequireUser />}>
        <Route element={<Layout />}>
          <Route index element={<h1 className="text-2xl font-bold">Overview</h1>} />
          <Route path="customers" element={<h1 className="text-2xl font-bold">Customers</h1>} />
          <Route element={<RequirePermission permission="team:manage" />}>
            <Route path="team" element={<h1 className="text-2xl font-bold">Team</h1>} />
          </Route>
          <Route path="*" element={<p>This page doesn't exist.</p>} />
        </Route>
      </Route>
    </Routes>
  );
}

export default App;
```

The guards are in the tree of routes. A new page inside `RequireUser` is protected automatically. You can't forget it.

```tsx
// src/main.tsx
import { StrictMode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import App from "./app/App";
import { createQueryClient } from "./app/queryClient";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={createQueryClient()}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
```

Start it in two terminals: `node --watch server/server.ts` and `npm run dev`.

::: details The start file of the demo on this page

```tsx
// src/AuthDemo.tsx
import { QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router";
import App from "./app/App";
import { createQueryClient } from "./app/queryClient";
import { startDemoApi } from "./mocks/demo";
import "./index.css";

startDemoApi();
const queryClient = createQueryClient();

function AuthDemo() {
  return (
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <App />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

export default AuthDemo;
```

```ts
// src/mocks/demo.ts
import { createApi } from "./api";
import type { Session } from "./api";

/** Answers all requests of this page inside the browser. */
export function startDemoApi(userId: string | null = null) {
  const handle = createApi();
  const session: Session = { userId };
  window.fetch = async (input, init) => {
    await new Promise((resolve) => setTimeout(resolve, 300));
    return handle(new Request(new URL(String(input), window.location.href), init), session);
  };
}
```

:::

## 7. Tests

The tests use the practice server directly, without a network. A helper opens the app for a certain person:

```ts
// src/setupTests.ts
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

// jsdom doesn't know these two methods yet
HTMLDialogElement.prototype.showModal ??= function showModal(this: HTMLDialogElement) {
  this.open = true;
};
HTMLDialogElement.prototype.close ??= function close(this: HTMLDialogElement) {
  this.open = false;
};
```

```tsx
// src/mocks/openApp.tsx
import { QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { vi } from "vitest";
import App from "../app/App";
import { createQueryClient } from "../app/queryClient";
import { createApi } from "./api";
import type { Session } from "./api";

const userIds = { anna: "u1", ben: "u2", carla: "u3" };

export function openApp(address = "/", person?: keyof typeof userIds) {
  const handle = createApi(new Date("2026-12-23"));
  const session: Session = { userId: person ? userIds[person] : null };
  const send = (path: string, init?: RequestInit) =>
    handle(new Request(new URL(path, "http://localhost"), init), session);
  vi.stubGlobal("fetch", vi.fn(send));

  render(
    <QueryClientProvider client={createQueryClient()}>
      <MemoryRouter initialEntries={[address]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return { user: userEvent.setup(), session, send };
}
```

```tsx
// src/features/users/auth.test.tsx
import { screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { openApp } from "../../mocks/openApp";
import { can, roles } from "./user";
import type { User } from "./user";

it("knows the permissions of each role", () => {
  const list = roles.map((role) => {
    const user: User = { id: "1", name: "", email: "", role };
    return [role, can(user, "customers:write"), can(user, "customers:delete")];
  });
  expect(list).toEqual([
    ["admin", true, true],
    ["editor", true, false],
    ["viewer", false, false],
  ]);
});

it("leads to the login, and back to the page", async () => {
  const { user } = openApp("/customers");
  await user.type(await screen.findByLabelText("Email"), "carla@example.com");
  await user.type(screen.getByLabelText("Password"), "wrong");
  await user.click(screen.getByRole("button", { name: "Log in" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("email or the password is wrong");

  await user.clear(screen.getByLabelText("Password"));
  await user.type(screen.getByLabelText("Password"), "demo");
  await user.click(screen.getByRole("button", { name: "Log in" }));
  expect(await screen.findByRole("heading", { name: "Customers" })).toBeVisible();
});

it("shows the team page only to admins", async () => {
  openApp("/team", "ben");
  expect(await screen.findByRole("alert")).toHaveTextContent("no access");
  expect(screen.queryByRole("link", { name: "Team" })).not.toBeInTheDocument();
});

it("logs out, and the next person starts at the beginning", async () => {
  const { user, session } = openApp("/customers", "anna");
  await user.click(await screen.findByRole("link", { name: "Log out" }));
  await user.type(await screen.findByLabelText("Email"), "ben@example.com");
  expect(session.userId).toBeNull();

  await user.type(screen.getByLabelText("Password"), "demo");
  await user.click(screen.getByRole("button", { name: "Log in" }));
  expect(await screen.findByRole("heading", { name: "Overview" })).toBeVisible();
  expect(screen.getByText(/Ben Editor/)).toBeVisible();
});
```

`openApp` needs `vi`, so it is a test file, although its name doesn't end in `.test`. It is only imported by tests, and never becomes a part of the built app.

## Common bugs

| Problem | Cause |
| --- | --- |
| The login page flickers after a reload | `undefined` and `null` are treated the same |
| After the logout, the next user sees old data for a moment | The cache wasn't emptied |
| After the logout, the next person lands on the last page | The guard remembers the page. Use a page outside of it |
| Endless circle between `/login` and `/` | The login page is inside `RequireUser` |
| Locally everything works, but online the login is lost | The cookie has `Secure`, but the page uses `http`. Or the API has another address |

## Exercises

**Exercise 1.** The new role "accountant" may delete customers, but not edit them. What do you change?

**Exercise 2.** Why isn't it enough to protect only `/team` with `RequirePermission`?

**Exercise 3.** Where would you add "Your session ends in 2 minutes"? What must the server send for this?

## Solutions

**Exercise 1.** `roles` and `permissions` in `user.ts`, and of course the server. No component changes.

**Exercise 2.** The user could call `/api/users` directly. The server must check the role too, and our server does.

**Exercise 3.** In `Layout`, because it is visible on all protected pages. The server must say when the session ends, for example with a field `expiresAt` in `/api/me`. `useCountdown` from Lesson 137 can be used again.
