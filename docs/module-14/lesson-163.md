# Lesson 163: Project 4, an admin dashboard: plan and foundation

Module 14, Project 4. The goal is to plan a complete internal tool, and to build its foundation: server, folders, and general components.

<DemoFrame name="l167-1/AdminDemo" sizes fixedHeight minHeight="640" reuse />

This is the finished app. Log in with one of these accounts. The password is always `demo`:

| Email | Role | May |
| --- | --- | --- |
| `anna@example.com` | Admin | Everything |
| `ben@example.com` | Editor | Create and edit customers |
| `carla@example.com` | Viewer | Only look |

<video controls preload="none" poster="/videos/lesson-163-demo-1.jpg" src="/videos/lesson-163-demo-1.mp4"></video>

The project has five lessons:

| Lesson | Content |
| --- | --- |
| 163 | Plan, server, general components |
| 164 | Login, roles, frame of the app |
| 165 | The table: search, filter, sort, pages |
| 166 | Create, edit, delete |
| 167 | Statistics, team page, tests, running it |

## 1. Requirements

An internet provider wants to manage its customers.

**Everybody**

1. must log in. Without a login, no page and no data can be seen.
2. sees the statistics on the first page.
3. can search, filter and sort customers. The address contains these settings, so that a link can be sent to a colleague.

**Editors and admins** create and edit customers. If two people edit the same customer, nobody's work is overwritten silently.

**Only admins** delete customers and change the roles of the team.

**Not part of it:** registration, password reset, several languages. It is just as important to write down what you **don't** build.

## 2. Decisions

| Question | Decision | Reason |
| --- | --- | --- |
| Vite or Next.js? | Vite | Internal, behind a login (Lesson 161) |
| Login | Session cookie | One website, one server (Lesson 148) |
| Server data | TanStack Query | Cache, loading, errors |
| Filters, page, sort | In the address | Links, Back button, reload |
| Global state | Almost none: only the short messages | Everything else is on the server or in the address |
| Forms | React Hook Form and Zod | Module 11 |
| Design | Tailwind | Module 10 |

Look at the line "Global state". An admin tool with 20 pages needs almost no store. This surprises many people.

## 3. The API

| Request | Role | Answer |
| --- | --- | --- |
| `POST /api/login` | everybody | 200 with the user, 401 |
| `POST /api/logout` | everybody | 204 |
| `GET /api/me` | everybody | The user, or 401 |
| `GET /api/stats` | logged in | Numbers for the first page |
| `GET /api/customers?q=&status=&sort=&page=` | logged in | `{ items, total, page, pageCount }` |
| `GET /api/customers/:id` | logged in | One customer, or 404 |
| `POST /api/customers` | editor, admin | 201, or 422 with errors for the fields |
| `PUT /api/customers/:id` | editor, admin | 200, 409 if somebody was faster, 422 |
| `DELETE /api/customers/:id` | admin | 204 |
| `GET /api/users`, `PATCH /api/users/:id` | admin | The team, and changing a role |

The **server** does the pagination. With 60 customers, the browser could do it too. With 60,000, it can't, so we build it right from the start.

## 4. Folders

```text
admin/
├── server/
│   └── server.ts               starts the practice server
├── e2e/                        Playwright (Lesson 167)
└── src/
    ├── main.tsx
    ├── index.css
    ├── app/
    │   ├── App.tsx             routes
    │   ├── Layout.tsx          menu and frame
    │   ├── CustomersRoute.tsx  connects customers and roles
    │   └── queryClient.ts
    ├── features/
    │   ├── users/              login, roles, team
    │   ├── customers/          table and forms
    │   └── dashboard/          statistics
    ├── ui/                     Button, Field, Dialog, Pagination, Toaster
    ├── lib/                    http.ts, dates.ts
    └── mocks/
        └── api.ts              the rules of the practice server
```

Login, roles and team are **one** feature, `users`. They always need each other, so a border between them would only disturb.

Set up the project:

```powershell
npm create vite@latest admin -- --template react-ts
cd admin
npm install react-router @tanstack/react-query react-hook-form zod @hookform/resolvers zustand
npm install tailwindcss @tailwindcss/vite
npm install --save-dev vitest jsdom @testing-library/react @testing-library/dom @testing-library/user-event @testing-library/jest-dom @playwright/test @axe-core/playwright
```

Take over `.oxlintrc.json` with the border rules from Lesson 158.

## 5. The practice server

In a real company, this part is written in Spring Boot. Our server keeps everything in memory. It is one function: a request goes in, and an answer comes out. So we can use it three times: for development, for the tests, and in the demo on this page.

```ts
// src/mocks/api.ts
import { z } from "zod";

type Role = "admin" | "editor" | "viewer";
type User = { id: string; name: string; email: string; role: Role };
type Customer = {
  id: string;
  name: string;
  email: string;
  plan: "basic" | "pro" | "business";
  status: "active" | "paused";
  createdAt: string;
  version: number;
};
export type Session = { userId: string | null };

const PAGE_SIZE = 8;
const plans = ["basic", "pro", "business"] as const;

const customerInput = z.object({
  name: z.string().trim().min(2, "At least 2 characters").max(80),
  email: z.email("This is not an email address"),
  plan: z.enum(plans),
  status: z.enum(["active", "paused"]),
});

function createCustomers(today: Date): Customer[] {
  const firstNames = ["Anna", "Ben", "Carla", "David", "Elena", "Felix", "Gayane", "Hugo"];
  const lastNames = ["Sommer", "Petrosyan", "Rossi", "Novak", "Haddad", "Meyer", "Silva"];
  return Array.from({ length: 53 }, (_, index) => {
    const name = `${firstNames[index % 8]} ${lastNames[(index * 3) % 7]}`;
    const created = new Date(today.getTime() - index * 3.4 * 86_400_000);
    return {
      id: `c${index + 1}`,
      name,
      email: `${name.toLowerCase().replace(" ", ".")}${index + 1}@example.com`,
      plan: plans[index % 5 === 0 ? 2 : index % 2],
      status: index % 6 === 5 ? "paused" : "active",
      createdAt: created.toISOString().slice(0, 10),
      version: 1,
    };
  });
}

const json = (body: unknown, status = 200) => Response.json(body, { status });
const problem = (status: number, message: string, errors: Record<string, string> = {}) =>
  json({ message, errors }, status);
const noContent = () => new Response(null, { status: 204 });

export function createApi(today = new Date()) {
  let customers = createCustomers(today);
  let nextId = customers.length + 1;
  let users: User[] = [
    { id: "u1", name: "Anna Admin", email: "anna@example.com", role: "admin" },
    { id: "u2", name: "Ben Editor", email: "ben@example.com", role: "editor" },
    { id: "u3", name: "Carla Viewer", email: "carla@example.com", role: "viewer" },
  ];

  /** Checks the fields. An email may exist only once. */
  function readInput(body: unknown, ownId?: string) {
    const result = customerInput.safeParse(body);
    if (!result.success) {
      const errors = result.error.issues.map(({ path, message }) => [String(path[0]), message]);
      return { problem: problem(422, "Please check your input", Object.fromEntries(errors)) };
    }
    const { email } = result.data;
    if (customers.some((customer) => customer.email === email && customer.id !== ownId)) {
      const errors = { email: "There is already a customer with this email" };
      return { problem: problem(422, "Please check your input", errors) };
    }
    return { data: result.data };
  }

  function listCustomers(search: URLSearchParams) {
    const text = (search.get("q") ?? "").toLowerCase();
    const status = search.get("status") ?? "all";
    const sort = search.get("sort") ?? "name";
    const key = sort.replace("-", "") === "createdAt" ? "createdAt" : "name";
    const direction = sort.startsWith("-") ? -1 : 1;

    const found = customers
      .filter(({ name, email }) => `${name} ${email}`.toLowerCase().includes(text))
      .filter((customer) => status === "all" || customer.status === status)
      .toSorted((a, b) => direction * (a[key].localeCompare(b[key]) || a.id.localeCompare(b.id)));
    const pageCount = Math.max(1, Math.ceil(found.length / PAGE_SIZE));
    const page = Math.min(Math.max(1, Number(search.get("page")) || 1), pageCount);
    const items = found.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
    return json({ items, total: found.length, page, pageCount });
  }

  function getStats() {
    const months = Array.from({ length: 6 }, (_, index) =>
      new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 5 + index, 1))
        .toISOString()
        .slice(0, 7),
    );
    return json({
      total: customers.length,
      active: customers.filter(({ status }) => status === "active").length,
      byPlan: plans.map((plan) => ({
        plan,
        count: customers.filter((customer) => customer.plan === plan).length,
      })),
      byMonth: months.map((month) => ({
        month,
        count: customers.filter(({ createdAt }) => createdAt.startsWith(month)).length,
      })),
    });
  }

  return async function handle(request: Request, session: Session): Promise<Response> {
    const url = new URL(request.url);
    const [, , resource, id] = url.pathname.split("/");
    const route = `${request.method} ${resource}${id ? "/:id" : ""}`;
    const body: unknown = await request.json().catch(() => null);

    if (route === "POST login") {
      const login = z.object({ email: z.string(), password: z.string() }).safeParse(body);
      const user = users.find(({ email }) => email === login.data?.email);
      if (!user || login.data?.password !== "demo") {
        return problem(401, "The email or the password is wrong");
      }
      session.userId = user.id;
      return json(user);
    }
    if (route === "POST logout") {
      session.userId = null;
      return noContent();
    }

    // From here on, everybody must be logged in
    const me = users.find((user) => user.id === session.userId);
    if (!me) return problem(401, "Please log in");
    if (route === "GET me") return json(me);
    if (route === "GET stats") return getStats();
    if (route === "GET customers") return listCustomers(url.searchParams);

    // The real protection. The app only hides the buttons
    const needsAdmin = resource === "users" || request.method === "DELETE";
    const needsEditor = request.method !== "GET";
    if (needsAdmin && me.role !== "admin") return problem(403, "Only for admins");
    if (needsEditor && me.role === "viewer") return problem(403, "You may only look");

    if (route === "GET users") return json(users);
    if (route === "PATCH users/:id") {
      const change = z.object({ role: z.enum(["admin", "editor", "viewer"]) }).safeParse(body);
      if (!change.success) return problem(422, "Unknown role");
      if (id === me.id) return problem(409, "You can't change your own role");
      users = users.map((user) => (user.id === id ? { ...user, ...change.data } : user));
      return json(users.find((user) => user.id === id));
    }
    if (route === "POST customers") {
      const input = readInput(body);
      if (input.problem) return input.problem;
      const createdAt = today.toISOString().slice(0, 10);
      const created = { ...input.data, id: `c${nextId++}`, createdAt, version: 1 };
      customers = [...customers, created];
      return json(created, 201);
    }

    const customer = customers.find((item) => item.id === id);
    if (resource !== "customers" || !customer) return problem(404, "This doesn't exist");
    if (request.method === "GET") return json(customer);
    if (request.method === "DELETE") {
      customers = customers.filter((item) => item.id !== id);
      return noContent();
    }
    if (request.method === "PUT") {
      const input = readInput(body, id);
      if (input.problem) return input.problem;
      const version = z.object({ version: z.number() }).safeParse(body).data?.version;
      if (version !== customer.version) {
        return problem(409, "Somebody else has changed this customer in the meantime");
      }
      const changed = { ...customer, ...input.data, version: customer.version + 1 };
      customers = customers.map((item) => (item.id === id ? changed : item));
      return json(changed);
    }
    return problem(405, "This is not possible");
  };
}
```

**The most important parts:**

1. **The check of the role is on the server.** The app hides buttons, but only these lines protect the data (Lesson 146).
2. **`version`** grows with each change. The app sends back the version that it has seen. If it is old, somebody else was faster, and the server answers 409. In JPA, this is `@Version`, called **optimistic locking**.
3. **An email may exist only once.** The browser can't check this, because it doesn't know all customers.
4. **A page that is too high** becomes the last page. This happens when you delete the only customer on page 7.

And the file that really starts it. It translates between Node.js and our function, and takes care of the cookie:

```ts
// server/server.ts
import { randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { createApi } from "../src/mocks/api.ts";
import type { Session } from "../src/mocks/api.ts";

const isTest = process.env.TEST_MODE === "true";
let handle = createApi();
const sessions = new Map<string, Session>();

createServer(async (request, response) => {
  if (isTest && request.url === "/api/test/reset") {
    handle = createApi();
    return response.writeHead(204).end();
  }

  let sessionId = /(?:^|; )sid=([^;]+)/.exec(request.headers.cookie ?? "")?.[1] ?? "";
  if (!sessions.has(sessionId) || request.url === "/api/login") {
    sessions.delete(sessionId);
    sessionId = randomUUID();
    sessions.set(sessionId, { userId: null });
    response.setHeader("Set-Cookie", `sid=${sessionId}; HttpOnly; SameSite=Lax; Path=/`);
  }

  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(chunk);
  const answer = await handle(
    new Request(`http://localhost${request.url}`, {
      method: request.method,
      body: chunks.length > 0 ? Buffer.concat(chunks) : undefined,
    }),
    sessions.get(sessionId)!,
  );

  response.writeHead(answer.status, Object.fromEntries(answer.headers));
  response.end(await answer.text());
}).listen(3001, () => console.log("API: http://localhost:3001"));
```

- **`HttpOnly`**: JavaScript can't read the cookie. Your React code never sees it.
- **A new session id at each login.** Otherwise an attacker could give somebody a known id before the login. This attack is called session fixation. Spring Security does the same.
- On a real server, `Secure` is added.

## 6. Settings

```ts
// vite.config.ts
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const proxy = { "/api": "http://localhost:3001" };

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { proxy },
  preview: { proxy },
  test: {
    environment: "jsdom",
    setupFiles: "./src/setupTests.ts",
    include: ["src/**/*.test.{ts,tsx}"],
    restoreMocks: true,
  },
});
```

```css
/* src/index.css */
@import "tailwindcss";

@theme {
  --color-brand: #1d4ed8;
  --color-brand-strong: #1e3a8a;
  --color-page: #f8fafc;
  --color-ink: #0f172a;
  --color-ink-soft: #475569;
  --color-line: #cbd5e1;
}

@layer base {
  body {
    background: var(--color-page);
    color: var(--color-ink);
  }

  :focus-visible {
    outline: 3px solid var(--color-brand);
    outline-offset: 2px;
  }
}
```

## 7. `lib`: requests and dates

```ts
// src/lib/http.ts
import { z } from "zod";

const problemSchema = z.object({
  message: z.string().catch("Something went wrong"),
  errors: z.record(z.string(), z.string()).catch({}),
});

export class ApiError extends Error {
  readonly status: number;
  readonly fieldErrors: Record<string, string>;

  constructor(status: number, message: string, fieldErrors: Record<string, string> = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

type Options = { method?: string; body?: unknown; signal?: AbortSignal };

/** Sends a request, and checks the answer with a schema. */
export async function request<T>(
  schema: z.ZodType<T>,
  path: string,
  { method = "GET", body, signal }: Options = {},
): Promise<T> {
  const response = await fetch(`/api${path}`, {
    method,
    signal,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const { message, errors } = problemSchema.parse(data ?? {});
    throw new ApiError(response.status, message, errors);
  }
  return schema.parse(data);
}

export const nothing = z.null();

export function getErrorText(error: unknown): string {
  if (error instanceof ApiError && error.status < 500) return error.message;
  return "This didn't work. Please try again.";
}
```

The schema is the **first** parameter, so nobody can forget it. `request(customerSchema, "/customers/c1")` returns a `Customer`, and it is really checked. For an empty answer (204), there is `nothing`.

```ts
// src/lib/dates.ts
const day = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" });
const month = new Intl.DateTimeFormat("en-GB", { month: "short", timeZone: "UTC" });

export const formatDate = (date: string) => day.format(new Date(date));
export const formatMonth = (yearMonth: string) => month.format(new Date(`${yearMonth}-01`));
```

## 8. `ui`: general components

```tsx
// src/ui/Button.tsx
import type { ComponentProps } from "react";

const variants = {
  primary: "bg-brand text-white hover:bg-brand-strong",
  secondary: "border border-line bg-white hover:bg-slate-100",
  danger: "bg-red-700 text-white hover:bg-red-800",
};

type Props = ComponentProps<"button"> & { variant?: keyof typeof variants };

function Button({ variant = "secondary", type = "button", className = "", ...rest }: Props) {
  return (
    <button
      type={type}
      className={`inline-flex h-10 cursor-pointer items-center justify-center rounded-lg px-4 font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${className}`}
      {...rest}
    />
  );
}

export default Button;
```

```tsx
// src/ui/Field.tsx
import { useId } from "react";
import type { ReactNode } from "react";

type ControlProps = {
  id: string;
  className: string;
  "aria-invalid": boolean;
  "aria-describedby": string | undefined;
};

type Props = {
  label: string;
  error?: string;
  children: (control: ControlProps) => ReactNode;
};

/** Connects a label and an error with any kind of input. */
function Field({ label, error, children }: Props) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div>
      <label htmlFor={id} className="mb-1 block font-medium">
        {label}
      </label>
      {children({
        id,
        className: `h-10 w-full rounded-lg border bg-white px-3 ${error ? "border-red-700" : "border-slate-500"}`,
        "aria-invalid": error !== undefined,
        "aria-describedby": error ? errorId : undefined,
      })}
      {error && (
        <p id={errorId} className="mt-1 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

export default Field;
```

`Field` works with `<input>`, `<select>` and everything that follows. It doesn't create the element, but gives you the right properties: `{(control) => <select {...control} />}`.

```tsx
// src/ui/Dialog.tsx
import { useId, useLayoutEffect, useRef } from "react";
import type { ReactNode } from "react";

type Props = { title: string; children: ReactNode; onClose: () => void };

/** Is open as long as it is rendered. */
function Dialog({ title, children, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  // Not useEffect: its cleanup would run when the dialog has already left the page
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog?.open) dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="m-auto w-full max-w-md rounded-xl bg-white p-6 text-ink backdrop:bg-black/50"
    >
      <h2 id={titleId} className="mb-4 text-xl font-bold">
        {title}
      </h2>
      {children}
    </dialog>
  );
}

export default Dialog;
```

This version is simpler than the one in Lesson 75: it has no `isOpen`. It is open as long as it exists: `{isOpen && <Dialog ...>}`. The advantage is that the form inside starts empty each time.

- **`onCancel`** is called for the Escape key. `preventDefault` stops the browser from closing the dialog itself. React decides.
- **The cleanup calls `close()`**, so that the browser gives the focus back to the button that opened it.
- **`useLayoutEffect`** is important for this. My first version had `useEffect`, and all component tests were green. The Playwright test in Lesson 167 found the bug: the cleanup of `useEffect` runs a little later, when React has already removed the dialog from the page. Then `close()` can't give the focus back anymore. The cleanup of `useLayoutEffect` runs **before** the removal.

```ts
// src/ui/toasts.ts
import { create } from "zustand";

type Toast = { id: number; text: string };

export const useToasts = create<{ toasts: Toast[] }>(() => ({ toasts: [] }));

let nextId = 1;

export function showToast(text: string) {
  const id = nextId++;
  useToasts.setState(({ toasts }) => ({ toasts: [...toasts, { id, text }] }));
  setTimeout(() => {
    useToasts.setState(({ toasts }) => ({ toasts: toasts.filter((toast) => toast.id !== id) }));
  }, 5000);
}
```

```tsx
// src/ui/Toaster.tsx
import { useToasts } from "./toasts";

function Toaster() {
  const toasts = useToasts((state) => state.toasts);

  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 bottom-4 grid gap-2">
      {toasts.map(({ id, text }) => (
        <p key={id} className="mx-auto rounded-lg bg-slate-800 px-4 py-2 text-white shadow-lg">
          {text}
        </p>
      ))}
    </div>
  );
}

export default Toaster;
```

The `<div role="status">` is **always** in the page, also when it is empty. A screen reader only reads changes in an area that it already knows.

```tsx
// src/ui/Pagination.tsx
import Button from "./Button";

type Props = { page: number; pageCount: number; onChange: (page: number) => void };

function Pagination({ page, pageCount, onChange }: Props) {
  if (pageCount <= 1) return null;

  return (
    <nav aria-label="Pages" className="flex items-center gap-3">
      <Button disabled={page <= 1} onClick={() => onChange(page - 1)}>
        Previous
      </Button>
      <span>
        Page {page} of {pageCount}
      </span>
      <Button disabled={page >= pageCount} onClick={() => onChange(page + 1)}>
        Next
      </Button>
    </nav>
  );
}

export default Pagination;
```

## 9. Test the server

The rules of the server are important, so we test them directly. No network is needed:

```ts
// src/mocks/api.test.ts
import { describe, expect, it } from "vitest";
import { createApi } from "./api";

function setup() {
  const handle = createApi(new Date("2026-12-23"));
  const session = { userId: null };
  return async (method: string, path: string, body?: unknown) => {
    const request = new Request(`http://localhost/api${path}`, {
      method,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const response = await handle(request, session);
    return { status: response.status, body: await response.json().catch(() => null) };
  };
}

const login = (email: string) => ({ email, password: "demo" });
const eva = { name: "Eva", email: "eva@example.com", plan: "pro", status: "active" };

describe("access", () => {
  it.each(["/me", "/stats", "/customers", "/users"])("needs a login for %s", async (path) => {
    expect((await setup()("GET", path)).status).toBe(401);
  });

  it.each([
    { email: "carla@example.com", create: 403, remove: 403, team: 403 },
    { email: "ben@example.com", create: 201, remove: 403, team: 403 },
    { email: "anna@example.com", create: 201, remove: 204, team: 200 },
  ])("checks the role of $email", async ({ email, create, remove, team }) => {
    const send = setup();
    await send("POST", "/login", login(email));

    expect((await send("POST", "/customers", eva)).status).toBe(create);
    expect((await send("DELETE", "/customers/c1")).status).toBe(remove);
    expect((await send("GET", "/users")).status).toBe(team);
  });
});

describe("customers", () => {
  it("searches, sorts and divides into pages", async () => {
    const send = setup();
    await send("POST", "/login", login("carla@example.com"));

    const { body } = await send("GET", "/customers?q=anna&sort=-createdAt&page=99");
    expect(body.total).toBe(7);
    expect(body.page).toBe(1);
    const dates = body.items.map((item: { createdAt: string }) => item.createdAt);
    expect(dates).toEqual(dates.toSorted().toReversed());
  });

  it("doesn't overwrite the work of others", async () => {
    const send = setup();
    await send("POST", "/login", login("ben@example.com"));

    expect((await send("PUT", "/customers/c1", { ...eva, version: 1 })).body.version).toBe(2);
    expect((await send("PUT", "/customers/c1", { ...eva, version: 1 })).status).toBe(409);
  });

  it("accepts each email only once", async () => {
    const send = setup();
    await send("POST", "/login", login("ben@example.com"));
    await send("POST", "/customers", eva);

    const { status, body } = await send("POST", "/customers", eva);
    expect(status).toBe(422);
    expect(body.errors.email).toContain("already");
  });
});
```

Run it with `npx vitest run src/mocks`.

## What you have now

- A server with roles, search and protection against overwriting.
- General parts that know nothing about customers.

**Before you continue:** how would you build the login? Which component checks if somebody is logged in, and where is the user saved? Write it down, and compare it with the next lesson.
