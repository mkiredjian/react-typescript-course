# Lesson 101: Refreshing tokens, and a complete login

Module 8, Chapter 3. The goal is to keep the user logged in without them noticing anything, and to connect the login with routes.

## The plan

```text
GET /api/orders            → 401  the access token is too old
POST /api/refresh          → 200  the cookie is still good: a new access token
GET /api/orders  (again)   → 200  the user has noticed nothing
```

If `/api/refresh` also answers with 401, the user really has to log in again.

## The difficult part: several requests at once

A page often sends three requests at the same time. If the token is too old, all three get a 401. Then this happens:

```text
❌ three refreshes                    ✅ one refresh for all
orders   401 → refresh → again        orders   401 ─┐
messages 401 → refresh → again        messages 401 ─┼─ refresh ─► all again
profile  401 → refresh → again        profile  401 ─┘
```

Many servers accept each refresh token **only once**. Then the second refresh fails, and the user is suddenly logged out. This bug is hard to find, because it happens only sometimes.

The solution is to remember the running promise:

```ts
let refreshing: Promise<boolean> | null = null;

function refreshOnce() {
  refreshing ??= refresh().finally(() => {
    refreshing = null;
  });
  return refreshing;
}
```

`??=` means "only if it is `null`". The first caller starts the refresh. All others receive **the same promise** and wait for the same result.

## The complete `http.ts`

```ts
// src/http.ts
import { fetch } from "./server"; // remove this line to use the real fetch

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

type Options = { method?: string; body?: unknown; signal?: AbortSignal };

let accessToken: string | null = null;
let refreshing: Promise<boolean> | null = null;

function send(url: string, { method = "GET", body, signal }: Options) {
  const headers = new Headers();
  if (body !== undefined) headers.set("Content-Type", "application/json");
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);

  return fetch(url, {
    method,
    headers,
    signal,
    credentials: "include",
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

async function readBody<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const problem = await response.json().catch(() => ({}));
    throw new ApiError(response.status, problem.message ?? "The request failed");
  }
  return response.status === 204 ? (undefined as T) : response.json();
}

async function refresh(): Promise<boolean> {
  const response = await send("/api/refresh", { method: "POST" });
  if (response.status === 401) {
    accessToken = null;
    return false;
  }
  accessToken = (await readBody<{ accessToken: string }>(response)).accessToken;
  return true;
}

function refreshOnce(): Promise<boolean> {
  refreshing ??= refresh().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

export async function request<T>(url: string, options: Options = {}): Promise<T> {
  let response = await send(url, options);
  if (response.status === 401 && (await refreshOnce())) {
    response = await send(url, options);
  }
  return readBody<T>(response);
}

export async function login(email: string, password: string): Promise<void> {
  const response = await send("/api/login", { method: "POST", body: { email, password } });
  accessToken = (await readBody<{ accessToken: string }>(response)).accessToken;
}

export async function logout(): Promise<void> {
  await readBody(await send("/api/logout", { method: "POST" }));
  accessToken = null;
}
```

**Important details:**

1. The request is repeated **only once**. If the second answer is also 401, it becomes a normal error. So there is no endless circle.
2. `login` and `refresh` use `send` directly. A 401 there means "wrong password" or "please log in", and must not start another refresh.
3. A 500 or a lost connection during the refresh throws an error, but doesn't delete the token. A short problem with the network must not log the user out.
4. `logout` tells the **server**, so that the cookie is deleted. JavaScript can't delete an `HttpOnly` cookie.

With Axios, the same logic belongs into a response interceptor (Lesson 95).

## The user is server data

Who is logged in? Only the server knows. So the user is **server data**, and we can treat it like products:

```ts
// src/auth.ts
import {
  QueryCache,
  QueryClient,
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { ApiError, login, logout, request } from "./http";

export type User = { name: string; email: string };

export const isUnauthorized = (error: unknown) =>
  error instanceof ApiError && error.status === 401;

export const meQuery = queryOptions({
  queryKey: ["me"],
  staleTime: Infinity,
  queryFn: async ({ signal }): Promise<User | null> => {
    try {
      return await request<User>("/api/me", { signal });
    } catch (error) {
      if (isUnauthorized(error)) return null; // nobody is logged in: a normal answer
      throw error;
    }
  },
});

export function createQueryClient() {
  const queryClient: QueryClient = new QueryClient({
    queryCache: new QueryCache({
      onError: (error) => {
        // The session has ended while the app was open
        if (isUnauthorized(error)) queryClient.setQueryData(meQuery.queryKey, null);
      },
    }),
    defaultOptions: {
      queries: {
        retry: (count, error) => !(error instanceof ApiError && error.status < 500) && count < 3,
      },
    },
  });
  return queryClient;
}

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { email: string; password: string }) =>
      login(input.email, input.password),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: meQuery.queryKey }),
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: logout,
    onSuccess: () => {
      queryClient.setQueryData(meQuery.queryKey, null);
      queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== "me" });
    },
  });
}
```

The three states from Lesson 88 come for free:

| Query | Meaning |
| --- | --- |
| `isPending` | Still checking, right after a refresh of the page |
| `data === null` | Guest |
| `data` is a user | Logged in |

- `retry` doesn't repeat errors below 500. A 404 or 401 will be the same at the next attempt, so waiting is useless.
- After the logout, **all other data is removed** from the cache. Otherwise the next person at this computer could see the orders of the last one.

## With routes

```tsx
// src/SessionDemo.tsx
import type { SubmitEvent } from "react";
import { QueryClientProvider, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, Navigate, Outlet, Route, Routes, useLocation } from "react-router";
import DemoBrowser from "./DemoBrowser";
import NetworkLog from "./NetworkLog";
import { createQueryClient, meQuery, useLogin, useLogout } from "./auth";
import { request } from "./http";

const queryClient = createQueryClient();

function RequireAuth() {
  const { data: user, isPending, isError } = useQuery(meQuery);
  const location = useLocation();

  if (isPending) return <p>One moment...</p>;
  if (isError) return <p role="alert">The server can't be reached.</p>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}

function LoginPage() {
  const { data: user } = useQuery(meQuery);
  const loginMutation = useLogin();
  const from: unknown = useLocation().state?.from;

  if (user) return <Navigate to={typeof from === "string" ? from : "/"} replace />;

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const password = String(new FormData(event.currentTarget).get("password"));
    loginMutation.mutate({ email: "anna@example.com", password });
  }

  return (
    <form onSubmit={handleSubmit}>
      <h3>Login as Anna</h3>
      <label>
        Password (demo) <input name="password" type="password" />
      </label>
      <button disabled={loginMutation.isPending}>
        {loginMutation.isPending ? "Please wait..." : "Log in"}
      </button>
      {loginMutation.isError && <p role="alert">{loginMutation.error.message}</p>}
    </form>
  );
}

function OrdersPage() {
  const queryClient = useQueryClient();
  const { data: orders, isPending, isError } = useQuery({
    queryKey: ["orders"],
    queryFn: () => request<{ id: number; total: number }[]>("/api/orders"),
  });

  function loadThreeThings() {
    queryClient.invalidateQueries({ queryKey: ["orders"] });
    request("/api/me").catch(() => {});
    request("/api/me").catch(() => {});
  }

  return (
    <>
      <h3>My orders</h3>
      {isPending && <p>Loading...</p>}
      {isError && <p role="alert">Your orders could not be loaded.</p>}
      {orders?.map((order) => (
        <p key={order.id}>
          Order {order.id}: €{order.total}
        </p>
      ))}
      <button onClick={loadThreeThings}>Send three requests at once</button>
    </>
  );
}

function Header() {
  const { data: user } = useQuery(meQuery);
  const logoutMutation = useLogout();
  return (
    <nav>
      <Link to="/">Home</Link> <Link to="/orders">My orders</Link>{" "}
      {user && <button onClick={() => logoutMutation.mutate()}>Log out {user.name}</button>}
    </nav>
  );
}

function SessionDemo() {
  return (
    <QueryClientProvider client={queryClient}>
      <DemoBrowser>
        <Header />
        <Routes>
          <Route path="/" element={<p>Welcome!</p>} />
          <Route path="/login" element={<LoginPage />} />
          <Route element={<RequireAuth />}>
            <Route path="/orders" element={<OrdersPage />} />
          </Route>
        </Routes>
        <NetworkLog />
      </DemoBrowser>
    </QueryClientProvider>
  );
}

export default SessionDemo;
```

<LiveDemo name="l101-1/SessionDemo" />

**Try this:**

1. Open "My orders", log in with `demo`, and you arrive at the orders.
2. Press "Send three requests at once" immediately. There are three requests.
3. Wait **8 seconds**, clear the log, and press it again. You see three times 401, then **one** `POST /api/refresh`, then the three requests again with 200. The page shows no error.
4. Log out, and open "My orders" again.

At the start, the log shows `GET /api/me` and `POST /api/refresh`. This is the question "is there still a session?" In a real app with a cookie, the answer after a refresh of the page would be yes.

## Several tabs

If the user logs out in one tab, the other tabs still show their data. `BroadcastChannel` sends a message to all tabs of your site:

```ts
const channel = new BroadcastChannel("auth");
channel.postMessage("logout");
channel.onmessage = () => queryClient.setQueryData(meQuery.queryKey, null);
```

## CSRF: the price of cookies

The browser sends cookies automatically. So a foreign page could try to send a form to **your** server, and the cookie would go with it. This attack is called **CSRF**.

- `SameSite=Strict` or `Lax` for the cookie stops most of these attacks.
- The access token in a header isn't affected, because a foreign page can't read or add it.
- If your app uses **only** a session cookie, also use the CSRF protection of your server, for example in Spring Security.

## Do you have to write this yourself?

For learning, yes. For a real product, look at a ready service or library first: Auth0, Clerk, Keycloak, or the login of your company. They also have password reset, two-factor login and protection against attacks. Login code is the worst place for a small mistake.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| A refresh for each failed request | Share one promise |
| Repeating without a limit | Only once |
| Logging out after each error of the refresh | Only after a 401 |
| Forgetting the cache at logout | Remove the data of the user |
| No "checking" state | The login page flickers after each refresh of the page |

## Exercises

**Exercise 1.** What happens in `refreshOnce` without `.finally(...)`?

**Exercise 2.** Why does `meQuery` return `null` for a 401 and not throw an error?

**Exercise 3.** An app shows the login page for a moment after each refresh of the page, although the user is logged in. Where is the mistake?

## Solutions

**Exercise 1.** `refreshing` keeps the finished promise forever. After 15 minutes, the next refresh would get the old result, no new token is loaded, and the user sees errors.

**Exercise 2.** "Nobody is logged in" is a normal situation, not a failure. As an error, it would look the same as "the server can't be reached".

**Exercise 3.** `RequireAuth` treats "still checking" like "guest". Check `isPending` first.
