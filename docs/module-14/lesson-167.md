# Lesson 167: Project 4, statistics, team and tests

Module 14, Project 4. The goal is to finish the app: the first page, the team page, end-to-end tests, and a last look at quality.

<DemoFrame name="l167-1/AdminDemo" sizes fixedHeight minHeight="640" />

The accounts: `anna@example.com` (admin), `ben@example.com` (editor), `carla@example.com` (viewer). The password is `demo`.

## 1. The statistics

```ts
// src/features/dashboard/stats.ts
import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { request } from "../../lib/http";

const statsSchema = z.object({
  total: z.number(),
  active: z.number(),
  byPlan: z.array(z.object({ plan: z.string(), count: z.number() })),
  byMonth: z.array(z.object({ month: z.string(), count: z.number() })),
});

export const statsQuery = queryOptions({
  queryKey: ["stats"],
  queryFn: ({ signal }) => request(statsSchema, "/stats", { signal }),
});

export function getPercent(part: number, total: number): number {
  return total === 0 ? 0 : Math.round((part / total) * 100);
}
```

`getPercent` thinks of the case `total === 0`. On the first day, there are no customers, and `0 / 0` is `NaN`.

The bars need no library. A bar is a box with a width:

```tsx
// src/features/dashboard/BarChart.tsx
type Props = { title: string; bars: { label: string; value: number }[] };

function BarChart({ title, bars }: Props) {
  const largest = Math.max(1, ...bars.map(({ value }) => value));

  return (
    <section aria-label={title} className="rounded-xl border border-line bg-white p-4">
      <h2 className="mb-3 font-bold">{title}</h2>
      <dl className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-2">
        {bars.map(({ label, value }) => (
          <div key={label} className="contents">
            <dt className="text-sm text-ink-soft">{label}</dt>
            <dd className="flex items-center gap-2">
              <span
                aria-hidden
                className="h-5 rounded-r bg-brand"
                style={{ width: `${(value / largest) * 85}%` }}
              />
              <span className="text-sm font-medium">{value}</span>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export default BarChart;
```

- The number is next to each bar. So the chart is exact, and a screen reader reads "pro, 21". The bar itself is `aria-hidden`.
- The bars start at zero. A bar that starts at 50 makes small differences look huge.
- One color is enough, because the labels already say what each bar is. Different colors would need a meaning.
- If you need lines, tooltips or zoom, use a library such as Recharts, and load it with `lazy`.

```tsx
// src/features/dashboard/DashboardPage.tsx
import { useQuery } from "@tanstack/react-query";
import { formatMonth } from "../../lib/dates";
import Button from "../../ui/Button";
import BarChart from "./BarChart";
import { getPercent, statsQuery } from "./stats";

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl border border-line bg-white p-4">
      <dt className="text-sm text-ink-soft">{label}</dt>
      <dd className="text-3xl font-bold">{value}</dd>
    </div>
  );
}

function DashboardPage() {
  const { data: stats, isError, refetch } = useQuery(statsQuery);

  if (isError) {
    return (
      <div role="alert">
        <p className="mb-2">The statistics could not be loaded.</p>
        <Button onClick={() => refetch()}>Try again</Button>
      </div>
    );
  }
  if (!stats) return <p>Loading...</p>;

  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Overview</h1>
      <dl className="mb-4 grid gap-4 sm:grid-cols-3">
        <StatCard label="Customers" value={stats.total} />
        <StatCard label="Active" value={`${getPercent(stats.active, stats.total)}%`} />
        <StatCard label="New this month" value={stats.byMonth.at(-1)?.count ?? 0} />
      </dl>
      <div className="grid gap-4 lg:grid-cols-2">
        <BarChart
          title="New customers per month"
          bars={stats.byMonth.map(({ month, count }) => ({
            label: formatMonth(month),
            value: count,
          }))}
        />
        <BarChart
          title="Customers by plan"
          bars={stats.byPlan.map(({ plan, count }) => ({ label: plan, value: count }))}
        />
      </div>
    </>
  );
}

export default DashboardPage;
```

```ts
// src/features/dashboard/index.ts
export { default as DashboardPage } from "./DashboardPage";
```

## 2. The team page

```tsx
// src/features/users/TeamPage.tsx
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getErrorText } from "../../lib/http";
import { showToast } from "../../ui/toasts";
import { useUser } from "./RequireUser";
import { roles } from "./user";
import type { Role } from "./user";
import { changeRole, fetchTeam } from "./usersApi";

const teamKey = ["team"];

function TeamPage() {
  const me = useUser();
  const queryClient = useQueryClient();
  const { data: team, isError } = useQuery({ queryKey: teamKey, queryFn: fetchTeam });
  const change = useMutation({
    mutationFn: changeRole,
    onSuccess: ({ name, role }) => showToast(`${name} is now ${role}`),
    onSettled: () => queryClient.invalidateQueries({ queryKey: teamKey }),
  });

  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Team</h1>
      {isError && <p role="alert">The team could not be loaded.</p>}
      {!team && !isError && <p>Loading...</p>}
      {change.isError && (
        <p role="alert" className="mb-4 text-red-700">
          {getErrorText(change.error)}
        </p>
      )}
      <ul className="grid gap-3">
        {team?.map(({ id, name, email, role }) => (
          <li
            key={id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-white p-4"
          >
            <span>
              <strong>{name}</strong>
              <br />
              <span className="text-sm text-ink-soft">{email}</span>
            </span>
            {id === me.id ? (
              <span>{role} (you)</span>
            ) : (
              <select
                aria-label={`Role of ${name}`}
                value={
                  change.isPending && change.variables.id === id ? change.variables.role : role
                }
                disabled={change.isPending}
                onChange={(event) => change.mutate({ id, role: event.target.value as Role })}
                className="h-10 rounded-lg border border-slate-500 bg-white px-3"
              >
                {roles.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

export default TeamPage;
```

- **You can't change your own role.** Otherwise the last admin could lock everybody out. The server checks this too.
- **`change.variables`** contains what is being sent at the moment. So the new role is visible immediately, and if the server refuses, the old one comes back. This is the simplest kind of optimistic update (Lesson 98).

```ts
// src/features/users/index.ts
export { default as LoginPage } from "./LoginPage";
export { default as LogoutPage } from "./LogoutPage";
export { RequirePermission, RequireUser, useUser } from "./RequireUser";
export { default as TeamPage } from "./TeamPage";
export { meQuery } from "./useAuth";
export { can } from "./user";
```

## 3. All routes

```tsx
// src/app/App.tsx
import { Suspense, lazy } from "react";
import { Route, Routes } from "react-router";
import { DashboardPage } from "../features/dashboard";
import { LoginPage, LogoutPage, RequirePermission, RequireUser, TeamPage } from "../features/users";
import Layout from "./Layout";

const CustomersRoute = lazy(() => import("./CustomersRoute"));

function App() {
  return (
    <Suspense fallback={<p className="p-6">Loading...</p>}>
      <Routes>
        <Route path="login" element={<LoginPage />} />
        <Route path="logout" element={<LogoutPage />} />
        <Route element={<RequireUser />}>
          <Route element={<Layout />}>
            <Route index element={<DashboardPage />} />
            <Route path="customers" element={<CustomersRoute />} />
            <Route element={<RequirePermission permission="team:manage" />}>
              <Route path="team" element={<TeamPage />} />
            </Route>
            <Route path="*" element={<p>This page doesn't exist.</p>} />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  );
}

export default App;
```

::: details The start file of the demo on this page

```tsx
// src/AdminDemo.tsx
import { QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router";
import App from "./app/App";
import { createQueryClient } from "./app/queryClient";
import { startDemoApi } from "./mocks/demo";
import "./index.css";

startDemoApi();
const queryClient = createQueryClient();

function AdminDemo() {
  return (
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <App />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

export default AdminDemo;
```

:::

## 4. The last component tests

```ts
// src/features/dashboard/stats.test.ts
import { expect, it } from "vitest";
import { getPercent } from "./stats";

it("calculates percent, also without customers", () => {
  expect(getPercent(45, 53)).toBe(85);
  expect(getPercent(0, 0)).toBe(0);
});
```

```tsx
// src/app/App.test.tsx
import { screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { openApp } from "../mocks/openApp";

it("shows the statistics", async () => {
  openApp("/", "carla");
  const plans = within(await screen.findByRole("region", { name: "Customers by plan" }));

  expect(screen.getByText("85%")).toBeVisible();
  expect(plans.getAllByRole("definition").map((item) => item.textContent)).toEqual([
    "21",
    "21",
    "11",
  ]);
});

it("changes the role of a colleague, but not the own one", async () => {
  const { user, send } = openApp("/team", "anna");
  await user.selectOptions(await screen.findByLabelText("Role of Carla Viewer"), "editor");

  expect(await screen.findByText("Carla Viewer is now editor")).toBeVisible();
  expect(screen.queryByLabelText("Role of Anna Admin")).not.toBeInTheDocument();
  const team = await (await send("/api/users")).json();
  expect(team[2].role).toBe("editor");
});
```

## 5. End-to-end tests with a saved login

In Lesson 141, I promised a better way than logging in for each test. Playwright logs in **once** for each role, and saves the cookies:

```ts
// playwright.config.ts
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  retries: process.env.CI ? 2 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: { baseURL: "http://localhost:4173", trace: "retain-on-failure" },
  projects: [
    { name: "login", testMatch: "login.setup.ts" },
    { name: "tests", use: { ...devices["Desktop Chrome"] }, dependencies: ["login"] },
  ],
  webServer: [
    {
      command: "node server/server.ts",
      port: 3001,
      env: { TEST_MODE: "true" },
      reuseExistingServer: false,
    },
    {
      command: "npm run build && npm run preview",
      url: "http://localhost:4173",
      reuseExistingServer: !process.env.CI,
    },
  ],
});
```

```ts
// e2e/login.setup.ts
import { expect, test } from "@playwright/test";

for (const name of ["anna", "carla"]) {
  test(`log in as ${name}`, async ({ page }) => {
    await page.goto("/");
    await page.getByLabel("Email").fill(`${name}@example.com`);
    await page.getByLabel("Password").fill("demo");
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();

    await page.context().storageState({ path: `e2e/.auth/${name}.json` });
  });
}
```

```ts
// e2e/admin.spec.ts
import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.beforeEach(async ({ request }) => {
  await request.post("http://localhost:3001/api/test/reset");
});

test.describe("as admin", () => {
  test.use({ storageState: "e2e/.auth/anna.json" });

  test("creates, finds, edits and deletes a customer", async ({ page }) => {
    await page.goto("/customers");
    await page.getByRole("button", { name: "New customer" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Name").fill("Zoe Zimmer");
    await dialog.getByLabel("Email").fill("zoe@example.com");
    await dialog.getByRole("button", { name: "Save" }).click();
    await expect(page.getByText("54 customers")).toBeVisible();

    await page.getByLabel("Search").fill("zoe");
    await expect(page).toHaveURL(/q=zoe/);
    await page.getByRole("button", { name: "Edit Zoe Zimmer" }).click();
    await dialog.getByLabel("Plan").selectOption("business");
    await dialog.getByRole("button", { name: "Save" }).click();
    await expect(page.getByRole("row", { name: /Zoe Zimmer.*business/ })).toBeVisible();

    await page.getByRole("button", { name: "Delete Zoe Zimmer" }).click();
    await dialog.getByRole("button", { name: "Delete" }).click();
    await expect(page.getByText("0 customers")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Customers" })).toBeFocused();
  });

  test("the dialog works with the keyboard", async ({ page }) => {
    await page.goto("/customers");
    const button = page.getByRole("button", { name: "New customer" });
    await button.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByLabel("Name", { exact: true })).toBeFocused();

    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();
    await expect(button).toBeFocused();
  });

  for (const address of ["/", "/customers", "/team"]) {
    test(`${address} has no accessibility problems that axe can find`, async ({ page }) => {
      await page.goto(address);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.getByText("Loading...")).toBeHidden();
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    });
  }

  test("nothing sticks out on a phone", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 700 });
    await page.goto("/customers");
    await expect(page.getByRole("table")).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});

test.describe("as viewer", () => {
  test.use({ storageState: "e2e/.auth/carla.json" });

  test("may only look, also without the app", async ({ page }) => {
    await page.goto("/customers");
    await expect(page.getByText("53 customers")).toBeVisible();
    await expect(page.getByRole("button", { name: "New customer" })).toBeHidden();

    const answer = await page.request.delete("/api/customers/c1");
    expect(answer.status()).toBe(403);
  });
});

test("without a login, there is only the login page", async ({ page }) => {
  await page.goto("/customers?status=paused");
  await expect(page.getByRole("heading", { name: "Log in" })).toBeVisible();

  await page.getByLabel("Email").fill("ben@example.com");
  await page.getByLabel("Password").fill("demo");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL(/customers\?status=paused/);
  await expect(page.getByText("8 customers")).toBeVisible();
});
```

- **`dependencies: ["login"]`** runs the login first. **`test.use({ storageState })`** gives each test the right cookies.
- Put `e2e/.auth` into `.gitignore`. In a real project, these files contain valid logins.
- The test "also without the app" sends the request **directly**, with the cookie of the viewer. It proves that the server protects the data, and not only the hidden button.

The result of all tests:

```text
npx vitest run
 Test Files  7 passed (7)
      Tests  32 passed (32)

npx playwright test
  10 passed (10.4s)
```

## 6. Run it

```powershell
# Terminal 1
node --watch server/server.ts

# Terminal 2
npm run dev
```

Open `http://localhost:5173`. Before you share it: `npm run build`, `npx oxlint`, `npx vitest run`, `npx playwright test`.

**With Spring Boot instead of the practice server:** delete `server/`, change the address in `proxy` to `http://localhost:8080`, and build the same requests in Java. The app doesn't have to change, because it knows only the agreement from Lesson 163.

## 7. Common bugs

| Problem | Cause |
| --- | --- |
| 404 for `/api/...` during development | The practice server isn't running, or the `proxy` is missing |
| A new session at each request | The address of the page is `127.0.0.1`, and the cookie belongs to `localhost` |
| After restarting the server, you are logged out | The sessions are in memory. A real server saves them |
| Buttons are visible, but the server says 403 | The role was changed, and `["me"]` is still old |
| The E2E test finds two dialogs | The first one is still closing. Wait for something visible first |

## 8. Improvements

1. **Easy:** a filter for the plan (Exercise in Lesson 165).
2. **Easy:** the bars lead to the filtered list.
3. **Medium:** select several customers with checkboxes, and pause them together.
4. **Medium:** export the current list as a CSV file. Be careful with names that begin with `=`. Excel would run them as a formula!
5. **Medium:** a page for one customer, `/customers/:id`, with the history of all changes.
6. **Difficult:** live updates with server-sent events: when a colleague changes something, the table shows it.
7. **Difficult:** the server in Spring Boot, with `@Version`, `@PreAuthorize` and Spring Data `Pageable`.

::: details Hint for improvement 4
Put a `'` in front of values that begin with `=`, `+`, `-` or `@`. This attack is called CSV injection. And put values with commas or quotes into quotes.
:::

## 9. What you have used

| Topic | Where |
| --- | --- |
| State in the address | `listParams.ts` |
| Server state, cache | `useCustomers`, `meQuery`, `statsQuery` |
| Forms, server errors | `CustomerDialog` |
| Roles, guards | `user.ts`, `RequireUser` |
| Protection against overwriting | `version`, 409 |
| Composition | `Field`, `renderActions`, `Dialog` |
| Borders between features | `CustomersRoute` |
| Accessibility | table, focus, `aria-sort`, `role="status"` |
| Tests on three levels | server, app, browser |

## Knowledge assessment

1. Why is the logged-in user a query, and not a store?
2. What is the difference between `undefined` and `null` for the user?
3. Who protects the customers from being deleted by a viewer?
4. Why does the server do the sorting?
5. What happens if two people save the same customer?
6. Where would you look first if after the logout the old numbers are still visible?

::: details Show the answers
1. The server knows who is logged in. After a reload, the app asks it again.
2. `undefined`: we don't know it yet. `null`: nobody is logged in.
3. The server, with the check of the role. The app only hides the button.
4. The browser has only one page of the data.
5. The second one gets 409, sees a message, and can load the newest version.
6. In `useLogout`: is the cache emptied?
:::

## Project 4 is complete

This is an app as many companies use it every day. In **Module 15**, you bring it online: builds, Vercel, Netlify, Nginx, automatic checks and Git.
