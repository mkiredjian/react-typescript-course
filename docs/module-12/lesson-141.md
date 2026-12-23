# Lesson 141: Playwright for difficult cases

Module 12, Chapter 3. The goal is to test errors, time, phones and accessibility, and to find out why a test fails. This lesson also reviews Chapter 3.

## A false answer in a real browser

How does the shop look when the server is broken? You can't break the real one for a test. With `page.route`, Playwright stands between the browser and the server:

```ts
// e2e/problems.spec.ts
import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.beforeEach(async ({ request }) => {
  await request.post("http://localhost:3001/api/test/reset");
});

test("the customer can try again after an error", async ({ page }) => {
  let isBroken = true;
  await page.route("**/api/events", (route) =>
    isBroken ? route.fulfill({ status: 500 }) : route.continue(),
  );
  await page.goto("/");

  // TanStack Query tries 3 more times before it gives up
  await expect(page.getByRole("alert")).toBeVisible({ timeout: 15_000 });
  isBroken = false;
  await page.getByRole("button", { name: "Try again" }).click();

  await expect(page.getByRole("link", { name: "Night of Jazz" })).toBeVisible();
});

test("the reservation ends after 10 minutes", async ({ page }) => {
  await page.clock.install();
  await page.goto("/events/1");
  await expect(page.getByText("Your tickets are reserved for")).toBeVisible();

  await page.clock.runFor("10:05");

  await expect(page.getByRole("alert")).toContainText("Your time is over");
});

test("everything works with the keyboard", async ({ page }) => {
  await page.goto("/events/1");
  await page.getByRole("button", { name: "One ticket more" }).focus();

  await page.keyboard.press("Enter");
  await expect(page.getByRole("status")).toHaveText("2");

  await page.keyboard.press("Tab");
  await page.keyboard.press("Space");
  await expect(page.getByRole("checkbox", { name: "I am a student" })).toBeChecked();

  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status")).toContainText("Your order number is");
});

for (const address of ["/", "/events/1"]) {
  test(`${address} has no accessibility problems that axe can find`, async ({ page }) => {
    await page.goto(address);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    const { violations } = await new AxeBuilder({ page }).analyze();

    expect(violations).toEqual([]);
  });
}

test("the list fits on the screen", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("list")).toBeVisible();

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
});
```

**What is new:**

1. **`page.route`** catches requests. `fulfill` answers itself, `continue` lets the request pass, and `abort` acts like a broken connection.
2. **`page.clock`** is the fake clock of the browser. `runFor("10:05")` lets 10 minutes and 5 seconds pass, with all timers.
3. **`page.keyboard`** presses real keys. The focus moves as it does for a real user.
4. **`AxeBuilder`** looks for accessibility problems: missing labels, weak contrast, wrong roles (Lesson 121). Install it with `npm install --save-dev @axe-core/playwright`. Automatic tools find only a part of the problems. The keyboard test finds others.
5. **`page.evaluate`** runs code inside the page. If the page is wider than the window, the user has to scroll sideways.

**MSW or `page.route`?** Use MSW in component tests with Vitest, and `page.route` in Playwright. But don't replace every request in E2E tests. Then you test without the server again, only slower.

## Phones

Add a second project to the configuration:

```ts
projects: [
  { name: "desktop", use: { ...devices["Desktop Chrome"] } },
  { name: "phone", use: { ...devices["Pixel 7"] } },
],
```

Now each test runs twice: once with a large window, once with the size, the touch screen and the browser name of a phone. `--project=phone` runs only one of them. For Safari, use `devices["iPhone 15"]` and `npx playwright install webkit`.

Run everything:

```text
  ✓   1 [desktop] › problems.spec.ts:8:1 › the customer can try again after an error (7.7s)
  ✓   2 [desktop] › problems.spec.ts:23:1 › the reservation ends after 10 minutes (313ms)
  ...
  ✓  18 [phone] › tickets.spec.ts:34:1 › a link to a concert can be opened directly (238ms)

  18 passed (23.5s)
```

## Why did it fail?

A test failed in the night on a server. You didn't see it. For this, there is the **trace**: a recording of everything, with a picture of the page before and after each action, the network and the console.

```powershell
npx playwright show-report
```

Click the failed test, then **View Trace**.

![The Playwright report of a failed test](/images/playwright-report.png)

For this picture, I changed the expected order number to 9999. The report shows what was expected, what was there instead, and the line in the test.

| In the trace | Use |
| --- | --- |
| Actions | Click on a step to see the page at that moment |
| Before / After | What did the click change? |
| Network | Did the server answer? With what? |
| Console | Was there an error in the app? |
| Source | The line in the test |

## Flaky tests

A **flaky** test is sometimes green and sometimes red, without a change in the code. The common reasons:

| Reason | Fix |
| --- | --- |
| Fixed waiting time | `await expect(...)` |
| `expect(await locator.isVisible())` | `await expect(locator).toBeVisible()` |
| Tests share data | Reset it, or create own data for each test |
| Animations | `reducedMotion: "reduce"` under `use: { contextOptions }` |
| Time or chance | `page.clock`, or fixed test data |
| A real bug in the app | It happens to your users too |

Don't forget the last line. "Just run it again" hides real bugs. `retries: 2` is only an emergency solution on the server, and the report marks such tests as "flaky".

To check a test, run it many times: `npx playwright test -g "buys two" --repeat-each=20`.

## Repeated steps

If five tests begin with the same clicks, write a function:

```ts
// e2e/actions.ts
import type { Page } from "@playwright/test";

export async function openConcert(page: Page, title: string) {
  await page.goto("/");
  await page.getByRole("link", { name: title }).click();
}
```

In larger projects, you also see classes with such functions, called **page objects**. As a Java developer, you may know them from Selenium. For most projects, simple functions are enough.

**Login:** don't log in through the form in every test. Log in once, save the cookies with `storageState`, and let the other tests start with them. We do this in Project 4.

## What belongs into E2E tests?

- The ways that must never break: find, buy, pay, log in.
- Things that need a real browser or server: links, reloads, several users.
- One accessibility check for each kind of page.

Everything else is faster and easier in Vitest. Our 49 Vitest tests need about 7 seconds, and most of that is preparation. A single Playwright test for an error needs the same time.

## Exercises

**Exercise 1.** Write a test: the internet connection breaks while the customer buys. The page must show a message, and the button "Buy" must work again.

**Exercise 2.** A colleague writes `await page.waitForTimeout(3000)` before each check. The tests take 6 minutes, and they still fail sometimes. Explain both.

**Exercise 3.** Why do we reset the data **before** each test and not after it?

## Solutions

**Exercise 1.**

```ts
test("the customer can buy again after a lost connection", async ({ page }) => {
  await page.route("**/api/orders", (route) => route.abort(), { times: 1 });
  await page.goto("/events/1");
  await page.getByRole("button", { name: "Buy" }).click();
  await expect(page.getByRole("alert")).toBeVisible();

  await page.getByRole("button", { name: "Buy" }).click();
  await expect(page.getByRole("status")).toContainText("1001");
});
```

This test shows a weakness too: the customer reads "Failed to fetch". That is a text for developers. A better message belongs into `send` in `events.ts`.

**Exercise 2.** A fixed time is always wrong. If the page is ready after 100 ms, you lose 2.9 seconds. If the server needs 3.1 seconds, the test fails. `await expect` waits exactly as long as necessary.

**Exercise 3.** If a test stops with an error, the cleanup after it may not run. If you clean up before, each test has a safe start.

## Chapter 3 review

**Key takeaways**

- E2E tests check that all parts really work together. Few are enough.
- Playwright waits by itself, but only with `await` and with locators.
- Each test starts with fresh data and a fresh browser.
- The trace shows what happened. Look there before you guess.

**Terminology**

| Term | Meaning |
| --- | --- |
| End-to-end test | Uses the whole app with a real browser |
| Locator | A description of an element, used at the action |
| Headless | A browser without a window |
| Trace | The recording of a test |
| Flaky | Sometimes green, sometimes red |

**Knowledge assessment**

1. What does Playwright check before it clicks?
2. Why do we test the result of `npm run build`?
3. When do you use `page.route`?
4. A test fails only on the server. What do you do first?
5. Your team has 300 E2E tests that take 2 hours. What do you suggest?

::: details Show the answers
1. That the element is there, visible, not moving, enabled and not covered.
2. The customers get this version. Some errors exist only there.
3. For situations that you can't create with the real server, such as errors.
4. Open the trace of the failed run.
5. Move the checks of single rules into unit and component tests. Keep the few most important ways as E2E tests.
:::
