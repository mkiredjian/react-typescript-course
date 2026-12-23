# Lesson 178: Project 5, login and boards in React

Module 15, Project 5. The goal is to connect the frontend with our own API: registration, login, and the list of boards.

<DemoFrame name="l178-1/BoardsDemo" sizes fixedHeight minHeight="560" />

`anna@example.com` with `demo-password`, or create your own account.

## 1. What we take over

Many parts are finished. Copy these files from Project 4 without any change:

| Files | Lesson |
| --- | --- |
| `src/index.css`, `src/lib/http.ts` | 163 |
| `src/ui/`: `Button`, `Field`, `Dialog`, `toasts`, `Toaster` | 163 |
| `.oxlintrc.json` with the border rules | 158 |

This is the reward for clear borders: `ui` and `lib` knew nothing about customers, so they fit here too.

Vite needs the plugin for Tailwind, and the way to the API:

```ts
// vite.config.ts
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { proxy: { "/api": "http://localhost:3001" } },
  test: {
    environment: "jsdom",
    setupFiles: "./src/setupTests.ts",
    include: ["{src,server,shared}/**/*.test.{ts,tsx}"],
    restoreMocks: true,
  },
});
```

In `tsconfig.app.json`, add `"shared"` to `include`.

## 2. Requests and hooks for the login

```ts
// src/features/auth/authApi.ts
import { userSchema } from "../../../shared/schemas";
import type { LoginInput, RegisterInput } from "../../../shared/schemas";
import { ApiError, nothing, request } from "../../lib/http";

/** null means: nobody is logged in. */
export async function fetchMe() {
  try {
    return await request(userSchema, "/auth/me");
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

export const login = (input: LoginInput) =>
  request(userSchema, "/auth/login", { method: "POST", body: input });

export const register = (input: RegisterInput) =>
  request(userSchema, "/auth/register", { method: "POST", body: input });

export const logout = () => request(nothing, "/auth/logout", { method: "POST", body: {} });
```

The types `LoginInput` and `RegisterInput` come from the same file that the server uses. If the server needs one more field tomorrow, `tsc` shows an error **here**, before anybody starts the app.

`logout` sends an empty object, so that the request has the type JSON.

```ts
// src/features/auth/useAuth.ts
import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import type { User } from "../../../shared/schemas";
import { fetchMe, login, logout, register } from "./authApi";

export const meQuery = queryOptions({ queryKey: ["me"], queryFn: fetchMe, staleTime: Infinity });

function useStartSession<Input>(send: (input: Input) => Promise<User>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: send,
    onSuccess: (user) => queryClient.setQueryData(meQuery.queryKey, user),
  });
}

export const useLogin = () => useStartSession(login);
export const useRegister = () => useStartSession(register);

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: logout,
    onSuccess: () => {
      queryClient.setQueryData(meQuery.queryKey, null);
      queryClient.removeQueries({ predicate: ({ queryKey }) => queryKey[0] !== "me" });
    },
  });
}
```

Login and registration do the same afterwards: they save the user. So both use one small hook.

## 3. One page for login and registration

```tsx
// src/features/auth/AuthPage.tsx
import type { ReactNode } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { Link, Navigate, useLocation } from "react-router";
import { loginSchema, registerSchema } from "../../../shared/schemas";
import { ApiError, getErrorText } from "../../lib/http";
import Button from "../../ui/Button";
import Field from "../../ui/Field";
import { meQuery, useLogin, useRegister } from "./useAuth";

type FrameProps = { title: string; error: Error | null; children: ReactNode; footer: ReactNode };

function AuthFrame({ title, error, children, footer }: FrameProps) {
  const { data: user } = useQuery(meQuery);
  const location = useLocation();
  if (user) return <Navigate to={location.state?.from ?? "/"} replace />;

  return (
    <main className="mx-auto max-w-sm p-6">
      <p className="mb-1 font-semibold text-brand">Teamboard</p>
      <h1 className="mb-6 text-2xl font-bold">{title}</h1>
      {children}
      {error && (
        <p role="alert" className="mt-4 text-red-700">
          {getErrorText(error)}
        </p>
      )}
      <p className="mt-6">{footer}</p>
    </main>
  );
}

export function LoginPage() {
  const login = useLogin();
  const { state } = useLocation();
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });
  const { errors } = formState;

  return (
    <AuthFrame
      title="Log in"
      error={login.error}
      footer={
        <>
          No account yet?{" "}
          <Link to="/register" state={state} className="underline">
            Register
          </Link>
        </>
      }
    >
      <form
        noValidate
        className="grid gap-4"
        onSubmit={(event) => handleSubmit((input) => login.mutate(input))(event)}
      >
        <Field label="Email" error={errors.email?.message}>
          {(control) => (
            <input {...control} {...register("email")} type="email" autoComplete="username" />
          )}
        </Field>
        <Field label="Password" error={errors.password?.message}>
          {(control) => (
            <input
              {...control}
              {...register("password")}
              type="password"
              autoComplete="current-password"
            />
          )}
        </Field>
        <Button type="submit" variant="primary" disabled={login.isPending}>
          {login.isPending ? "Please wait..." : "Log in"}
        </Button>
      </form>
    </AuthFrame>
  );
}

export function RegisterPage() {
  const createAccount = useRegister();
  const { state } = useLocation();
  const { register, handleSubmit, setError, formState } = useForm({
    resolver: zodResolver(registerSchema),
    mode: "onTouched",
    defaultValues: { name: "", email: "", password: "" },
  });
  const { errors } = formState;

  const send = handleSubmit;
  const showServerErrors = (error: Error) => {
    const message = error instanceof ApiError ? error.fieldErrors.email : undefined;
    if (message) setError("email", { message }, { shouldFocus: true });
  };

  return (
    <AuthFrame
      title="Create an account"
      error={createAccount.error}
      footer={
        <>
          You have an account?{" "}
          <Link to="/login" state={state} className="underline">
            Log in
          </Link>
        </>
      }
    >
      <form
        noValidate
        className="grid gap-4"
        onSubmit={(event) =>
          send((input) => createAccount.mutate(input, { onError: showServerErrors }))(event)
        }
      >
        <Field label="Name" error={errors.name?.message}>
          {(control) => <input {...control} {...register("name")} autoComplete="name" />}
        </Field>
        <Field label="Email" error={errors.email?.message}>
          {(control) => (
            <input {...control} {...register("email")} type="email" autoComplete="username" />
          )}
        </Field>
        <Field label="Password" error={errors.password?.message}>
          {(control) => (
            <input
              {...control}
              {...register("password")}
              type="password"
              autoComplete="new-password"
            />
          )}
        </Field>
        <Button type="submit" variant="primary" disabled={createAccount.isPending}>
          {createAccount.isPending ? "Please wait..." : "Register"}
        </Button>
      </form>
    </AuthFrame>
  );
}
```

- **`zodResolver(registerSchema)`**: the browser checks with the same rules as the server. The user sees "at least 10 characters" immediately, and the server would say the same words.
- **"This email already exists"** can only be known by the server. Its answer lands at the right field.
- **`state={state}`** in the links: if somebody opens a link to a board, and first has to register, they still arrive at this board.

## 4. The guard

```tsx
// src/features/auth/RequireUser.tsx
import { createContext, use } from "react";
import { useQuery } from "@tanstack/react-query";
import { Navigate, Outlet, useLocation } from "react-router";
import type { User } from "../../../shared/schemas";
import Button from "../../ui/Button";
import { meQuery } from "./useAuth";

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
```

```tsx
// src/features/auth/LogoutPage.tsx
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

```ts
// src/features/auth/index.ts
export { LoginPage, RegisterPage } from "./AuthPage";
export { default as LogoutPage } from "./LogoutPage";
export { RequireUser, useUser } from "./RequireUser";
export { meQuery } from "./useAuth";
```

Both files are almost the same as in Lesson 164. There, you find the reasons for each part.

## 5. The boards

```ts
// src/features/boards/boardsApi.ts
import { z } from "zod";
import { boardSchema, boardSummarySchema } from "../../../shared/schemas";
import { nothing, request } from "../../lib/http";

export const boardPath = (boardId: string) => `/boards/${encodeURIComponent(boardId)}`;

export const fetchBoards = () => request(z.array(boardSummarySchema), "/boards");

export const fetchBoard = (boardId: string) => request(boardSchema, boardPath(boardId));

export const createBoard = (input: { name: string }) =>
  request(boardSummarySchema, "/boards", { method: "POST", body: input });

export const deleteBoard = (boardId: string) =>
  request(nothing, boardPath(boardId), { method: "DELETE" });

export const addMember = (boardId: string, input: { email: string }) =>
  request(boardSchema, `${boardPath(boardId)}/members`, { method: "POST", body: input });
```

```ts
// src/features/boards/useBoards.ts
import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { createBoard, fetchBoard, fetchBoards } from "./boardsApi";

export const boardsQuery = queryOptions({ queryKey: ["boards"], queryFn: fetchBoards });

export const boardQuery = (boardId: string) =>
  queryOptions({ queryKey: ["boards", boardId], queryFn: () => fetchBoard(boardId) });

export function useCreateBoard() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createBoard,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: boardsQuery.queryKey, exact: true }),
  });
}
```

The keys form a tree: `["boards"]`, `["boards", id]`, and in the next lesson `["boards", id, "tasks"]`. `invalidateQueries(["boards"])` would load **everything** below again. With `exact: true`, it is only the list.

```tsx
// src/features/boards/BoardsPage.tsx
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router";
import { boardInputSchema } from "../../../shared/schemas";
import { getErrorText } from "../../lib/http";
import Button from "../../ui/Button";
import Field from "../../ui/Field";
import { boardsQuery, useCreateBoard } from "./useBoards";

function NewBoardForm() {
  const navigate = useNavigate();
  const create = useCreateBoard();
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(boardInputSchema),
    defaultValues: { name: "" },
  });

  function send(input: { name: string }) {
    create.mutate(input, { onSuccess: ({ id }) => navigate(`/boards/${id}`) });
  }

  return (
    <form
      noValidate
      onSubmit={(event) => handleSubmit(send)(event)}
      className="mb-6 flex max-w-md items-start gap-2"
    >
      <div className="flex-1">
        <Field
          label="New board"
          error={
            formState.errors.name?.message ??
            (create.error ? getErrorText(create.error) : undefined)
          }
        >
          {(control) => <input {...control} {...register("name")} autoComplete="off" />}
        </Field>
      </div>
      <Button type="submit" variant="primary" className="mt-7" disabled={create.isPending}>
        Create
      </Button>
    </form>
  );
}

function BoardsPage({ userId }: { userId: string }) {
  const { data: boards, isError, refetch } = useQuery(boardsQuery);

  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">My boards</h1>
      <NewBoardForm />
      {isError && (
        <div role="alert">
          <p className="mb-2">The boards could not be loaded.</p>
          <Button onClick={() => refetch()}>Try again</Button>
        </div>
      )}
      {!boards && !isError && <p>Loading...</p>}
      {boards?.length === 0 && <p>You have no boards yet. Create your first one.</p>}
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {boards?.map(({ id, name, ownerId, openTasks }) => (
          <li key={id} className="rounded-xl border border-line bg-white p-4">
            <Link to={`/boards/${id}`} className="text-lg font-bold break-words underline">
              {name}
            </Link>
            <p className="text-ink-soft">
              {openTasks === 1 ? "1 open task" : `${openTasks} open tasks`}
              {ownerId !== userId && ", shared with you"}
            </p>
          </li>
        ))}
      </ul>
    </>
  );
}

export default BoardsPage;
```

`BoardsPage` receives the `userId` as a prop, because the feature `boards` doesn't know the feature `auth`.

```ts
// src/features/boards/index.ts
export { default as BoardsPage } from "./BoardsPage";
```

## 6. The frame

```ts
// src/app/queryClient.ts
import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { meQuery } from "../features/auth";
import { ApiError } from "../lib/http";

export function createQueryClient() {
  function handleError(error: Error) {
    const isLoggedIn = Boolean(queryClient.getQueryData(meQuery.queryKey));
    if (error instanceof ApiError && error.status === 401 && isLoggedIn) {
      queryClient.setQueryData(meQuery.queryKey, null);
    }
  }

  const queryClient = new QueryClient({
    queryCache: new QueryCache({ onError: handleError }),
    mutationCache: new MutationCache({ onError: handleError }),
    defaultOptions: {
      queries: {
        staleTime: 10_000,
        retry: (count, error) => count < 2 && !(error instanceof ApiError && error.status < 500),
      },
    },
  });
  return queryClient;
}
```

```tsx
// src/app/Layout.tsx
import { Link, Outlet } from "react-router";
import { useUser } from "../features/auth";
import Toaster from "../ui/Toaster";

function Layout() {
  const user = useUser();

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-b border-line bg-white px-4 py-3">
        <Link to="/" className="text-lg font-bold">
          Teamboard
        </Link>
        <p>
          {user.name}{" "}
          <Link to="/logout" className="ml-2 underline">
            Log out
          </Link>
        </p>
      </header>
      <main className="mx-auto max-w-6xl p-4">
        <Outlet />
      </main>
      <Toaster />
    </>
  );
}

export default Layout;
```

```tsx
// src/app/App.tsx
import { Route, Routes } from "react-router";
import { LoginPage, LogoutPage, RegisterPage, RequireUser, useUser } from "../features/auth";
import { BoardsPage } from "../features/boards";
import Layout from "./Layout";

function BoardsRoute() {
  return <BoardsPage userId={useUser().id} />;
}

function App() {
  return (
    <Routes>
      <Route path="login" element={<LoginPage />} />
      <Route path="register" element={<RegisterPage />} />
      <Route path="logout" element={<LogoutPage />} />
      <Route element={<RequireUser />}>
        <Route element={<Layout />}>
          <Route index element={<BoardsRoute />} />
          <Route path="boards/:boardId" element={<p>The board follows in Lesson 179.</p>} />
          <Route path="*" element={<p>This page doesn't exist.</p>} />
        </Route>
      </Route>
    </Routes>
  );
}

export default App;
```

```ts
// src/zodConfig.ts
import { z } from "zod";

// Our Content Security Policy forbids eval. So Zod shouldn't even try it.
z.config({ jitless: true });
```

```tsx
// src/main.tsx
import "./zodConfig"; // must stay the first import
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

**`jitless`:** Zod usually creates fast checking functions while the app is running. For this, it needs `new Function`, and our server forbids it (Lesson 149). Zod notices this and works without it, but the browser writes an error into the console each time. With `jitless`, everything stays quiet. The setting counts only for schemas that are created **afterwards**, and ours are created during the imports. So it needs a file of its own, and it must be the first import. The end-to-end test in Lesson 180 found this problem.

Start both parts, each in its own terminal:

```powershell
npm run dev:api
npm run dev
```

Open `http://localhost:5173`, and register. The file `data/teamboard.db` now contains your account. Add `data` to `.gitignore`!

## 7. The real API without a server

This part is special. Our `createApp` needs only a `Store`, passwords and a cookie. So it runs **in the browser** and in the component tests, with the storage from Lesson 176:

```ts
// src/mocks/memoryApi.ts
import type { Context } from "hono";
import { createApp } from "../../server/app";
import type { SessionCookie } from "../../server/auth/sessions";
import { createMemoryStore } from "../../server/store/memoryStore";

/** Not safe at all! Only for tests and the demo. */
const fakePasswords = {
  hash: async (password: string) => `fake:${password}`,
  verify: async (password: string, saved: string) => saved === `fake:${password}`,
};

function createMemoryCookie(): SessionCookie {
  let token: string | undefined;
  return {
    read: () => token,
    write: (_c: Context, newToken: string) => {
      token = newToken;
    },
    clear: () => {
      token = undefined;
    },
  };
}

export async function createMemoryApi(today = new Date()) {
  const store = createMemoryStore();
  const inDays = (days: number) =>
    new Date(today.getTime() + days * 86_400_000).toISOString().slice(0, 10);

  const passwordHash = await fakePasswords.hash("demo-password");
  const anna = (await store.createUser({
    name: "Anna",
    email: "anna@example.com",
    passwordHash,
  }))!;
  const ben = (await store.createUser({ name: "Ben", email: "ben@example.com", passwordHash }))!;

  const website = await store.createBoard("Website", anna.id);
  await store.addMember(website.id, ben.id);
  const add = (title: string, assigneeId: string | null, dueDate: string | null) =>
    store.createTask(website.id, { title, description: "", assigneeId, dueDate });
  await add("Write the texts", anna.id, inDays(3));
  await add("Choose the photos", null, null);
  const logo = await add("Draw the logo", ben.id, inDays(-2));
  const domain = await add("Buy the domain", anna.id, null);
  await store.moveTask(website.id, logo.id, "doing");
  await store.moveTask(website.id, domain.id, "done");

  /** Each call is a browser of its own, all with the same data. */
  function openBrowser() {
    const app = createApp({ store, passwords: fakePasswords, cookie: createMemoryCookie() });
    return async (path: string, init?: RequestInit) => {
      const headers = new Headers(init?.headers);
      // A real browser adds the header "Origin", and csrf() checks it. JSON is allowed without it.
      if (!headers.has("Content-Type")) headers.set("Content-Type", "application/json");
      return app.fetch(new Request(new URL(path, "http://localhost"), { ...init, headers }));
    };
  }
  return { store, openBrowser, anna, ben, boardId: website.id };
}
```

```ts
// src/mocks/demo.ts
import { createMemoryApi } from "./memoryApi";

/** Answers all requests of this page with the real API code, inside the browser. */
export function startDemoApi() {
  const browser = createMemoryApi().then(({ openBrowser }) => openBrowser());
  window.fetch = async (input, init) => {
    await new Promise((resolve) => setTimeout(resolve, 250));
    return (await browser)(String(input), init);
  };
}
```

So the demo on this page isn't an imitation. The checks, the rights and the error messages come from the same code as on the real server. This is possible because of the interface `Store`. A clear border pays off in places that you didn't plan.

`src/mocks` imports from `server`. For tests and the demo, this is all right, because `main.tsx` never imports this folder.

::: details The start file of the demo

```tsx
// src/BoardsDemo.tsx
import { QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router";
import App from "./app/App";
import { createQueryClient } from "./app/queryClient";
import { startDemoApi } from "./mocks/demo";
import "./index.css";

startDemoApi();
const queryClient = createQueryClient();

function BoardsDemo() {
  return (
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <App />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

export default BoardsDemo;
```

:::

## 8. Tests

```ts
// src/setupTests.ts
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";
import { useToasts } from "./ui/toasts";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  useToasts.setState({ toasts: [] });
});

if (typeof HTMLDialogElement !== "undefined") {
  // jsdom doesn't know these two methods yet
  HTMLDialogElement.prototype.showModal ??= function showModal(this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close ??= function close(this: HTMLDialogElement) {
    this.open = false;
  };
}
```

The `if` is necessary, because the server tests run without a browser environment, and this file is loaded for them too.

```tsx
// src/mocks/openApp.tsx
import { QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { vi } from "vitest";
import App from "../app/App";
import { createQueryClient } from "../app/queryClient";
import { createMemoryApi } from "./memoryApi";

type Options = { address?: (boardId: string) => string; as?: "anna" | "ben" };

export async function openApp({ address = () => "/", as }: Options = {}) {
  const api = await createMemoryApi(new Date("2026-12-23"));
  const send = api.openBrowser();
  if (as) {
    await send("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: `${as}@example.com`, password: "demo-password" }),
    });
  }
  vi.stubGlobal("fetch", vi.fn(send));

  render(
    <QueryClientProvider client={createQueryClient()}>
      <MemoryRouter initialEntries={[address(api.boardId)]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return { user: userEvent.setup(), ...api };
}
```

```tsx
// src/app/App.test.tsx
import { screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { openApp } from "../mocks/openApp";

it("registers a new person", async () => {
  const { user } = await openApp({ address: () => "/register" });
  await user.type(await screen.findByLabelText("Name"), "Carla");
  await user.type(screen.getByLabelText("Email"), "anna@example.com");
  await user.type(screen.getByLabelText("Password"), "short");
  await user.click(screen.getByRole("button", { name: "Register" }));
  expect(await screen.findByText(/at least 10 characters/)).toBeVisible();

  await user.type(screen.getByLabelText("Password"), "-but-now-long");
  await user.click(screen.getByRole("button", { name: "Register" }));
  expect(await screen.findByText(/already an account/)).toBeVisible();
  expect(screen.getByLabelText("Email")).toHaveFocus();

  await user.clear(screen.getByLabelText("Email"));
  await user.type(screen.getByLabelText("Email"), "carla@example.com");
  await user.click(screen.getByRole("button", { name: "Register" }));
  expect(await screen.findByText(/no boards yet/)).toBeVisible();
});

it("shows my boards after the login", async () => {
  const { user } = await openApp();
  await user.type(await screen.findByLabelText("Email"), "ben@example.com");
  await user.type(screen.getByLabelText("Password"), "wrong");
  await user.click(screen.getByRole("button", { name: "Log in" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("is wrong");

  await user.clear(screen.getByLabelText("Password"));
  await user.type(screen.getByLabelText("Password"), "demo-password");
  await user.click(screen.getByRole("button", { name: "Log in" }));

  expect(await screen.findByRole("link", { name: "Website" })).toBeVisible();
  expect(screen.getByText("3 open tasks, shared with you")).toBeVisible();
});

it("logs out", async () => {
  const { user } = await openApp({ as: "anna" });
  await user.click(await screen.findByRole("link", { name: "Log out" }));
  expect(await screen.findByRole("heading", { name: "Log in" })).toBeVisible();
});
```

## Common bugs

| Problem | Cause |
| --- | --- |
| 404 for all requests | `npm run dev:api` isn't running |
| `Cannot find module './app'` on the server | The ending `.ts` is missing in the import |
| Login works, but the next request says 401 | `COOKIE_SECURE=true` without HTTPS |
| `node:sqlite` appears in an error of Vite | Something in `src` imports from `server/store/sqliteStore.ts` |

## Exercises

**Exercise 1.** Show the strength of the password while typing. Which rule do you use?

**Exercise 2.** Why isn't it a problem that everybody can read `registerSchema` in the browser?

## Solutions

**Exercise 1.** Length first: below 10 "too short", from 10 "all right", from 16 "good". For more, there is the library `zxcvbn`. It also knows frequent passwords such as `password123`.

**Exercise 2.** It contains only rules, and no secrets. The protection is that the server checks the same rules again.
