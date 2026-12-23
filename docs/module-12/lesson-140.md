# Lesson 140: End-to-end tests with Playwright

Module 12, Chapter 3. The goal is to test the whole app: a real browser, a real server, a real purchase.

## What is still missing?

All our tests are green. But could you be sure that the shop works? These things are not tested yet:

- Is the address `/api/events` right, and does the real server answer in this form?
- Is `main.tsx` right? No test uses it.
- Can the browser display the page, with the CSS and the routes?

An **end-to-end test** (E2E) starts everything and uses the app like a customer. **Playwright** controls the browser: Chromium (the basis of Chrome and Edge), Firefox and WebKit (the basis of Safari).

You may know Selenium from Java. The most important difference: Playwright **waits automatically**. You don't write `sleep` or `WebDriverWait`.

## A small real server

We need a server that really runs. This one keeps its data in memory. Node.js can run TypeScript files directly:

```ts
// server/server.ts
import { createServer } from "node:http";
import type { IncomingMessage, ServerResponse } from "node:http";

type ConcertEvent = { id: string; title: string; ticketPrice: number; available: number };

const createEvents = (): ConcertEvent[] => [
  { id: "1", title: "Night of Jazz", ticketPrice: 4500, available: 40 },
  { id: "2", title: "Rock at the Lake", ticketPrice: 6200, available: 3 },
  { id: "3", title: "Piano Evening", ticketPrice: 2800, available: 0 },
];

let events = createEvents();
let nextOrder = 1001;

function answer(response: ServerResponse, status: number, body: unknown) {
  response.writeHead(status, { "Content-Type": "application/json" });
  response.end(JSON.stringify(body));
}

async function readJson(request: IncomingMessage) {
  let text = "";
  for await (const chunk of request) text += chunk;
  return JSON.parse(text);
}

const server = createServer(async (request, response) => {
  try {
    switch (`${request.method} ${request.url}`) {
      case "GET /api/events":
        return answer(response, 200, events);
      case "POST /api/orders": {
        const { eventId, quantity } = await readJson(request);
        const event = events.find((item) => item.id === eventId);
        if (!event || !Number.isInteger(quantity) || quantity < 1) {
          return answer(response, 400, { message: "This order is not correct." });
        }
        if (event.available < quantity) {
          return answer(response, 409, { message: "There are not enough tickets left." });
        }
        event.available -= quantity;
        return answer(response, 201, { orderNumber: String(nextOrder++) });
      }
      case "POST /api/test/reset":
        if (process.env.TEST_MODE !== "true") break;
        events = createEvents();
        nextOrder = 1001;
        return answer(response, 200, {});
    }
    answer(response, 404, { message: "Not found" });
  } catch {
    answer(response, 400, { message: "The request could not be read." });
  }
});

server.listen(3001, () => console.log("API: http://localhost:3001"));
```

`/api/test/reset` brings the data back to the start. It works only if `TEST_MODE` is set. Never leave such an address open on a real server.

In production, the app and the API have the same address. During development, Vite passes the requests on:

```ts
// vite.config.ts
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const proxy = { "/api": "http://localhost:3001" };

export default defineConfig({
  plugins: [react()],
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

And here is `main.tsx`:

```tsx
// src/main.tsx
import { StrictMode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import App from "./App";
import "./app.css";

const queryClient = new QueryClient();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
```

Try it in two terminals: `node server/server.ts` and `npm run dev`.

## Install Playwright

```powershell
npm install --save-dev @playwright/test
npx playwright install chromium
```

The second command downloads the browser (more than 100 MB). There is also `npm init playwright@latest`, which asks some questions and creates example files.

```ts
// playwright.config.ts
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: "http://localhost:4173",
    trace: "retain-on-failure",
  },
  projects: [{ name: "desktop", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "node server/server.ts",
      url: "http://localhost:3001/api/events",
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

| Setting | Meaning |
| --- | --- |
| `testDir` | The E2E tests have their own folder |
| `workers: 1` | One test after the other, because all tests use the same server data |
| `baseURL` | Then `page.goto("/")` is enough |
| `trace` | If a test fails, a complete recording is kept |
| `webServer` | Starts the API and the app, waits until they answer, and stops them at the end |

We test the **built** version with `vite preview`, not the development version. This is what the customers get.

`CI` is a variable that is set on servers for automatic checks, such as GitHub Actions. Module 15 covers this.

## The first test

```ts
// e2e/tickets.spec.ts
import { expect, test } from "@playwright/test";

test.beforeEach(async ({ request }) => {
  await request.post("http://localhost:3001/api/test/reset");
});

test("a customer finds a concert and buys two tickets", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Rock at the Lake" }).click();

  await expect(page).toHaveURL("/events/2");
  await page.getByRole("button", { name: "One ticket more" }).click();
  await expect(page.getByText("Total: €124.00")).toBeVisible();
  await page.getByRole("button", { name: "Buy" }).click();

  await expect(page.getByRole("status")).toHaveText("Thank you! Your order number is 1001.");
});

test("the last tickets are sold only once", async ({ page, browser }) => {
  const otherCustomer = await (await browser.newContext()).newPage();
  await page.goto("/events/2");
  await otherCustomer.goto("/events/2");

  for (const customer of [page, otherCustomer]) {
    await customer.getByRole("button", { name: "One ticket more" }).click();
  }
  await page.getByRole("button", { name: "Buy" }).click();
  await expect(page.getByRole("status")).toBeVisible();
  await otherCustomer.getByRole("button", { name: "Buy" }).click();

  await expect(otherCustomer.getByRole("alert")).toHaveText("There are not enough tickets left.");
});

test("a link to a concert can be opened directly", async ({ page }) => {
  await page.goto("/events/1");
  await expect(page.getByRole("heading", { name: "Night of Jazz" })).toBeVisible();

  await page.reload();
  await expect(page.getByRole("heading", { name: "Night of Jazz" })).toBeVisible();
});
```

**Line by line:**

1. **`{ page }`** is a tab in a completely fresh browser: no cookies, no storage. Each test gets its own.
2. **`{ request }`** sends requests without a browser. Here, it resets the data. So each test starts the same way.
3. **`page.getByRole(...)`** is called a **locator**. The names are the same as in Testing Library. But a locator doesn't search immediately. It is a description that is used at the click.
4. **`click()` waits** until the button is there, visible, not moving and not disabled.
5. **`await expect(locator).toBeVisible()` waits too**, up to 5 seconds. Don't forget the `await`.
6. **The second test** uses two customers with two separate browsers. No component test could check this, because the rule is on the server.

```powershell
npx playwright test
```

```text
Running 3 tests using 1 worker

  ✓  1 [desktop] › tickets.spec.ts:7:1 › a customer finds a concert and buys two tickets (365ms)
  ✓  2 [desktop] › tickets.spec.ts:19:1 › the last tickets are sold only once (502ms)
  ✓  3 [desktop] › tickets.spec.ts:34:1 › a link to a concert can be opened directly (229ms)
```

## Watch it live

<video controls preload="none" poster="/videos/lesson-140-demo-1.jpg" src="/videos/lesson-140-demo-1.mp4"></video>

The pictures on the right come from the real browser while the test was running. The code is slightly shortened.

| Command | What you see |
| --- | --- |
| `npx playwright test` | Only the result. The browser is invisible ("headless") |
| `npx playwright test --headed` | The browser window |
| `npx playwright test --ui` | A window with all tests. You can go back in time to every step. The best way to work |
| `npx playwright test --debug` | Step by step, with an inspector |
| `npx playwright show-report` | The report of the last run |
| `npx playwright codegen localhost:5173` | You click, and Playwright writes the code |

`codegen` is a nice beginning, but it only records actions. The checks, the most important part, must come from you.

## Two kinds of `expect`

```ts
// ✅ Waits until it is true
await expect(page.getByText("Total: €124.00")).toBeVisible();

// ❌ Looks exactly once, perhaps too early
expect(await page.getByText("Total: €124.00").isVisible()).toBe(true);
```

If you remember only one thing about Playwright, remember this one. The second version is the most frequent reason for tests that fail "sometimes".

## Exact or not?

A name matches if it is **contained** in the text, and capital letters don't matter. So `{ name: "Buy" }` also finds "Buy again". If a locator finds two elements, the click fails:

```text
Error: strict mode violation: getByRole('button', { name: 'Buy' }) resolved to 2 elements
```

Playwright doesn't guess. Use `{ name: "Buy", exact: true }`, or search in one area:

```ts
const row = page.getByRole("listitem").filter({ hasText: "Night of Jazz" });
await row.getByRole("button").click();
```

In Testing Library, it is the opposite: there, a text must match completely.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `await page.waitForTimeout(2000)` | Wait for something visible with `expect` |
| `page.locator("#root > div:nth-child(2) button")` | `getByRole` |
| Test 2 needs the data of test 1 | Reset the data before each test |
| Vitest finds the Playwright tests and fails | `include` in `vite.config.ts` (Lesson 136) |
| Every small case is an E2E test | Few E2E tests, many small ones |

## Exercises

**Exercise 1.** Which test level is right?

- a) `1–3, 7` for the seats
- b) The message for "sold out" from the server is shown
- c) Login, order and logout work online
- d) After a reload, the page `/events/1` is still there

**Exercise 2.** Write an E2E test: a customer opens `/hello` and sees "Page not found".

**Exercise 3.** What is wrong here?

```ts
test("shows the concerts", async ({ page }) => {
  page.goto("/");
  expect(page.getByRole("link", { name: "Night of Jazz" })).toBeVisible();
});
```

## Solutions

**Exercise 1.** a) Unit. b) Integration with MSW. c) End-to-end. d) End-to-end, because the server has to answer for every address.

**Exercise 2.**

```ts
test("unknown addresses show a message", async ({ page }) => {
  await page.goto("/hello");
  await expect(page.getByText("Page not found")).toBeVisible();
});
```

**Exercise 3.** Both lines need `await`. Without it, the test is over before the page is open. The Oxlint rule `typescript/no-floating-promises` finds this mistake (Lesson 143).
