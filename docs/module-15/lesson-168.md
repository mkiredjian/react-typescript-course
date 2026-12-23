# Lesson 168: The production build

Module 15, Chapter 1. The goal is to understand what customers really get, and to make it small.

## Two different apps

`npm run dev` and `npm run build` start from the same code, but they create two very different things:

| | Development | Production |
| --- | --- | --- |
| Goal | Fast for **you** | Fast for **the customer** |
| Files | Each file is sent alone, on demand | A few small files |
| Code | Readable, with warnings from React | Short names, no spaces, no warnings |
| `react-dom` | 1.2 MB with all checks | Without the checks, and much smaller |
| Types | Are **not** checked | `tsc -b` checks them first |
| `import.meta.env.DEV` | `true` | `false`, and code behind it is removed |

So never publish with `npm run dev`, and never measure the speed there. Lesson 9 showed the first build. Now we look inside.

## What `npm run build` does

This is the real output for the admin dashboard from Project 4:

```text
dist/index.html                           0.45 kB │ gzip:   0.29 kB
dist/assets/index-kacaWSYG.css           18.62 kB │ gzip:   4.62 kB
dist/assets/CustomersRoute-qEPgO-FK.js   48.83 kB │ gzip:  17.30 kB
dist/assets/index-8OdPWJUe.js           394.58 kB │ gzip: 121.53 kB
```

Four things have happened:

1. **Bundling:** 273 files became 2 JavaScript files.
2. **Minifying:** `customerInputSchema` became something like `t`.
3. **Tree shaking:** functions that nobody imports are left out.
4. **Splitting:** `CustomersRoute` is a file of its own, because of `lazy(() => import(...))`.

The column **gzip** is what really goes through the network, because servers compress text files.

## Why is there `kacaWSYG` in the name?

This is a **hash**: a short text that is calculated from the content. If the content changes, the name changes.

It solves an old problem. The browser should keep files, so that the second visit is fast. But how does it notice that there is a new version? With a hash, it is easy:

| File | Rule for the browser |
| --- | --- |
| `/assets/index-8OdPWJUe.js` | Keep it for a year. This name will **never** have another content |
| `/index.html` | Ask every time if there is a new one |

`index.html` is tiny and contains the names of the other files. A new version means: a new `index.html` with new names. Remember these two rules. In Lessons 170 and 171, you tell them to the server.

## Look inside

```powershell
npx vite-bundle-visualizer
```

This opens a picture in the browser. Each package is a rectangle, and its size shows how much it adds. Look for surprises:

- a package that you hardly use,
- the same package in two versions,
- something large that only one page needs.

## Making it smaller

Always measure before and after. The best measures, in this order:

### 1. Load pages later

`lazy` for pages that not everybody opens (Lesson 77). In our dashboard, a visitor of the first page saves 17 kB. With 20 pages, it would be hundreds.

### 2. Large libraries only when needed

```ts
const { exportToExcel } = await import("./exportToExcel"); // only after the click
```

### 3. Put stable packages into their own file

React changes a few times a year. Your code changes every day. If both are in one file, every release forces all visitors to load React again:

```ts
// vite.config.ts
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: "react",
              test: /node_modules[\\/](react|react-dom|scheduler|react-router)[\\/]/,
            },
          ],
        },
      },
    },
  },
});
```

In older projects with Vite 7 or below, this is called `rollupOptions.output.manualChunks`. Since Vite 8, the bundler is Rolldown, and `codeSplitting` is the new name.

I tried it with the dashboard, and changed one word in the menu:

| | First visit | After a small change of the app |
| --- | --- | --- |
| Everything together | 144 kB | 139 kB are loaded again |
| React in its own file | 144 kB | **57 kB** are loaded again |

The first visit doesn't get faster. But a colleague who works with the tool every day saves more than half after each release. Try it:

```ts
// src/buildPlan.ts
export type Change = "style" | "app" | "react";
type File = { name: string; size: number; changesWith: Change[] };

// Real sizes of the admin dashboard, in kB with gzip
const plans: Record<"together" | "separate", File[]> = {
  together: [
    { name: "index.css", size: 4.6, changesWith: ["style"] },
    { name: "index.js (app and React)", size: 121.5, changesWith: ["app", "react"] },
    { name: "CustomersRoute.js", size: 17.3, changesWith: ["app", "react"] },
  ],
  separate: [
    { name: "index.css", size: 4.6, changesWith: ["style"] },
    { name: "react.js", size: 81.4, changesWith: ["react"] },
    { name: "index.js (app)", size: 40.0, changesWith: ["app", "react"] },
    { name: "CustomersRoute.js", size: 17.3, changesWith: ["app", "react"] },
  ],
};
export type Plan = keyof typeof plans;

/** Which files must a returning visitor load after this change? */
export function getReload(plan: Plan, change: Change) {
  const files = plans[plan].map(({ name, size, changesWith }) => ({
    name,
    size,
    isReloaded: changesWith.includes(change),
  }));
  const total = files.reduce((sum, { size, isReloaded }) => sum + (isReloaded ? size : 0), 0);
  return { files, total: Math.round(total) };
}
```

```tsx
// src/CacheDemo.tsx
import { useState } from "react";
import { getReload } from "./buildPlan";
import type { Change, Plan } from "./buildPlan";

function CacheDemo() {
  const [plan, setPlan] = useState<Plan>("together");
  const [change, setChange] = useState<Change>("app");
  const { files, total } = getReload(plan, change);

  return (
    <>
      <label>
        What did you change?{" "}
        <select value={change} onChange={(event) => setChange(event.target.value as Change)}>
          <option value="style">A color</option>
          <option value="app">The text of a button</option>
          <option value="react">The version of React</option>
        </select>
      </label>
      <br />
      <label>
        <input
          type="checkbox"
          checked={plan === "separate"}
          onChange={(event) => setPlan(event.target.checked ? "separate" : "together")}
        />{" "}
        React in its own file
      </label>
      <ul>
        {files.map(({ name, size, isReloaded }) => (
          <li key={name}>
            {isReloaded ? "⬇️ load" : "✅ keep"} {name} ({size} kB)
          </li>
        ))}
      </ul>
      <p role="status">A returning visitor loads {total} kB.</p>
    </>
  );
}

export default CacheDemo;
```

<LiveDemo name="l168-1/CacheDemo" />

Don't overdo it. One file for each package means dozens of requests, and it is hard to understand. One or two groups are enough.

## The old tab problem

A user has had the app open since yesterday. Today, you publish a new version. The user clicks on "Customers", and the browser asks for `CustomersRoute-qEPgO-FK.js`. This file doesn't exist anymore! The result is a white page or an error.

Every app with `lazy` has this problem. Vite reports it with an event:

```ts
// src/reloadOnce.ts
const KEY = "reloaded-at";

/** Loads the page again, but never more than once a minute. */
export function reloadOnce(
  now = Date.now(),
  storage: Pick<Storage, "getItem" | "setItem"> = sessionStorage,
  reload = () => window.location.reload(),
): boolean {
  if (now - Number(storage.getItem(KEY)) < 60_000) return false;
  storage.setItem(KEY, String(now));
  reload();
  return true;
}
```

```ts
// in src/main.tsx, before createRoot
window.addEventListener("vite:preloadError", (event) => {
  if (reloadOnce()) event.preventDefault();
});
```

After the reload, the page has the new `index.html` with the right names. The minute protects you from an endless loop, if the file is missing for another reason. In that case, the error goes on to your error boundary.

This works only if the server doesn't keep `index.html` for a long time. You see: both rules belong together.

```ts
// src/build.test.ts
import { expect, it, vi } from "vitest";
import { getReload } from "./buildPlan";
import { reloadOnce } from "./reloadOnce";

it("keeps React if only the app has changed", () => {
  expect(getReload("together", "app").total).toBe(139);
  expect(getReload("separate", "app").total).toBe(57);
  expect(getReload("separate", "style").total).toBe(5);
});

it("reloads once, and not again and again", () => {
  const reload = vi.fn();
  const values = new Map<string, string>();
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
  };

  expect(reloadOnce(1_000_000, storage, reload)).toBe(true);
  expect(reloadOnce(1_010_000, storage, reload)).toBe(false);
  expect(reloadOnce(1_100_000, storage, reload)).toBe(true);
  expect(reload).toHaveBeenCalledTimes(2);
});
```

## Try the build before others do

```powershell
npm run build
npm run preview
```

Open `http://localhost:4173`. Some errors appear only here: a missing variable, a wrong path, or a file name with a wrong capital letter.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `vite preview` as the real web server | It is only for trying. Use Netlify, Vercel or Nginx |
| `dist` is in Git | It is created by the build. Add it to `.gitignore` |
| Changing a file inside `dist` | It is gone after the next build |
| White page in a subfolder such as `/admin/` | `base: "/admin/"` in `vite.config.ts` |
| A limit that is only raised: `chunkSizeWarningLimit: 5000` | Look for the reason |

## Exercises

**Exercise 1.** Why may the browser keep `/assets/index-8OdPWJUe.js` for a year, but not `index.html`?

**Exercise 2.** After a release, some users report a white page when they change the page. A reload helps. What happened?

**Exercise 3 (practice).** Build one of your projects. How large is the first page with gzip? Find the largest package with the visualizer.

## Solutions

**Exercise 1.** The name of the first file belongs to exactly one content. `index.html` always has the same name, but a new content after each release.

**Exercise 2.** Their tab was still open with the old version. The lazy file with the old name doesn't exist anymore. `vite:preloadError` with `reloadOnce` solves it.

**Exercise 3.** In most projects, `react-dom` is at the top. That is normal. If something else is larger, look at it more closely.
