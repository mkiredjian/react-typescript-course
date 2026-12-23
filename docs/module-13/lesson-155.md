# Lesson 155: Performance, the rules that matter

Module 13, Chapter 2. The goal is an order for your work: which measures help much, and which hardly at all.

In Module 6, you learned to find slow renders. But for most users, something else is slow: the **start** of the page. So here is the whole picture.

## What the user feels

Google measures three things, the **Core Web Vitals**. They are also a small part of the ranking in the search:

| Value | Question | Good |
| --- | --- | --- |
| **LCP**, Largest Contentful Paint | When do I see the main content? | up to 2.5 s |
| **INP**, Interaction to Next Paint | How fast does it react to a click? | up to 200 ms |
| **CLS**, Cumulative Layout Shift | Does the page jump while loading? | up to 0.1 |

"Good" means: for at least 75% of all visits. Your own computer with a fast connection doesn't count. In the DevTools, the tab **Lighthouse** gives a first estimate, and the tab **Performance** shows the values live.

## The order

Begin at the top. The first points often bring seconds, the last ones milliseconds:

1. **Smaller images**
2. **Less JavaScript at the start**
3. **Requests at the same time, not one after the other**
4. **No jumping**
5. **State in the right place**
6. Only then: `memo`, `useMemo` and similar things

## 1. Images

A photo from a phone has 4 MB. Your whole React app has 0.4 MB. So look here first.

```tsx
<img
  src="/lamp-800.webp"
  srcSet="/lamp-400.webp 400w, /lamp-800.webp 800w"
  sizes="(max-width: 600px) 100vw, 400px"
  width={800}
  height={600}
  alt="Desk lamp with a wooden foot"
  loading="lazy"
/>
```

- **WebP or AVIF** instead of PNG or JPG for photos: often less than half the size.
- **`srcSet`**: a phone loads the small version.
- **`width` and `height`**: the browser reserves the space, and nothing jumps.
- **`loading="lazy"`**: only when the user scrolls near it. **Not** for the large picture at the top! That one gets `fetchPriority="high"`.

## 2. Less JavaScript

Each kilobyte must be loaded, read and executed. On a cheap phone, this takes much longer than on your computer.

```powershell
npm run build
```

Look at the column `gzip` in the output. For a start page, less than about 170 kB of JavaScript is a good goal. To see what is inside, use a picture of the build:

```powershell
npx vite-bundle-visualizer
```

Then:

- **Load pages only when needed**, with `lazy` (Lesson 77). The admin area doesn't belong into the start page.
- **Large libraries only at the click:**

```ts
async function handleExport() {
  const { createPdf } = await import("./createPdf"); // the PDF library is loaded now
  await createPdf(invoice);
}
```

- **Look for smaller alternatives.** `Intl` replaces many date libraries.

## 3. Requests at the same time

```ts
// ❌ 300 + 300 + 300 ms: a waterfall
const user = await getUser();
const orders = await getOrders();
const news = await getNews();

// ✅ 300 ms
const [user, orders, news] = await Promise.all([getUser(), getOrders(), getNews()]);
```

In React, waterfalls hide in the tree: the parent loads and shows "Loading...", and only then does the child start **its** request. In the Network tab, it looks like stairs. Solutions:

- Several `useQuery` in the **same** component start together.
- Load with the router, before the page is shown (Lesson 89).
- Load when the mouse is over the link: `queryClient.prefetchQuery(...)` in `onMouseEnter`.

Try the difference:

```ts
// src/waterfall.ts
export type Step = { name: string; start: number; end: number };

const names = ["User", "Orders", "News"];

/** Measures three requests, one after the other or together. */
export async function measure(
  mode: "one by one" | "together",
  load: () => Promise<void>,
  now: () => number = () => performance.now(),
): Promise<Step[]> {
  const begin = now();
  const run = async (name: string): Promise<Step> => {
    const start = now() - begin;
    await load();
    return { name, start, end: now() - begin };
  };

  if (mode === "together") return Promise.all(names.map(run));

  const steps: Step[] = [];
  for (const name of names) steps.push(await run(name));
  return steps;
}
```

```tsx
// src/WaterfallDemo.tsx
import { useState } from "react";
import { measure } from "./waterfall";
import type { Step } from "./waterfall";

const request = () => new Promise<void>((resolve) => setTimeout(resolve, 300));
const modes = ["one by one", "together"] as const;

function WaterfallDemo() {
  const [steps, setSteps] = useState<Step[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const total = Math.max(0, ...steps.map((step) => step.end));

  async function handleStart(mode: (typeof modes)[number]) {
    setIsRunning(true);
    setSteps([]);
    setSteps(await measure(mode, request));
    setIsRunning(false);
  }

  return (
    <>
      {modes.map((mode) => (
        <button key={mode} disabled={isRunning} onClick={() => handleStart(mode)}>
          Load {mode}
        </button>
      ))}
      <div style={{ margin: "12px 0" }}>
        {steps.map(({ name, start, end }) => (
          <div key={name} style={{ display: "flex", gap: 8, margin: "4px 0" }}>
            <span style={{ width: 60 }}>{name}</span>
            <span style={{ flex: 1 }}>
              <span
                style={{
                  display: "block",
                  marginLeft: `${start / 10}%`,
                  width: `${(end - start) / 10}%`,
                  background: "#3451b2",
                  color: "#fff",
                  borderRadius: 4,
                  paddingLeft: 6,
                }}
              >
                {Math.round(end - start)} ms
              </span>
            </span>
          </div>
        ))}
      </div>
      <p role="status">
        {isRunning ? "Loading..." : steps.length > 0 && `Finished after ${Math.round(total)} ms`}
      </p>
    </>
  );
}

export default WaterfallDemo;
```

<LiveDemo name="l155-1/WaterfallDemo" />

```ts
// src/waterfall.test.ts
import { expect, it } from "vitest";
import { measure } from "./waterfall";

// A clock that moves only when a request ends
function createWorld() {
  let time = 0;
  let isWaiting = false;
  return {
    now: () => time,
    load: async () => {
      if (isWaiting) return Promise.resolve();
      isWaiting = true;
      await Promise.resolve();
      time += 300;
      isWaiting = false;
    },
  };
}

it("adds up the time one by one", async () => {
  const { load, now } = createWorld();
  const steps = await measure("one by one", load, now);

  expect(steps.map((step) => step.start)).toEqual([0, 300, 600]);
  expect(steps.at(-1)?.end).toBe(900);
});

it("starts everything at once together", async () => {
  const { load, now } = createWorld();
  const steps = await measure("together", load, now);

  expect(steps.map((step) => step.start)).toEqual([0, 0, 0]);
});
```

## 4. No jumping

Nothing is more annoying than a button that moves away before the click:

- `width` and `height`, or `aspect-ratio`, for images and videos.
- A **skeleton** in the size of the later content instead of a small "Loading...".
- Don't insert banners above the content.
- Fonts: `font-display: swap`, and load only the styles that you use.

## 5. State in the right place

The cheapest render is the one that doesn't happen. Before you write `memo`:

- **Move the state down.** If only the search field needs the text, it belongs into the search field.
- **Pass content as `children`.** It isn't rendered again if only the frame changes (Lesson 79).
- **Don't save what you can calculate** (Lesson 62).
- **Long lists:** show only the visible lines (Lesson 80).
- **Slow parts:** `useDeferredValue`, so that typing stays fast (Lesson 78).

## 6. And `memo`?

Without a measurement, `useMemo` and `useCallback` are only noise. They cost a little too: memory, a comparison in each render, and more difficult code. With the React Compiler, React does this work by itself.

Rule: **measure, change one thing, measure again.** If you can't see a difference in the Profiler, take it out again.

## A budget

Performance doesn't get worse in one day. It gets worse with every small package. So set a limit that is checked automatically:

```ts
// vite.config.ts
build: { chunkSizeWarningLimit: 300 }, // a warning above 300 kB
```

Better still is a check in the automatic tests: "The start page needs less than 170 kB". When it becomes red, the team has to decide consciously.

## Common mistakes

| Mistake | Better |
| --- | --- |
| Measuring with `npm run dev` | The development version is much slower. Measure the build |
| Optimizing on a fast computer | DevTools: "Slow 4G" and "CPU 4x slowdown" |
| `loading="lazy"` for the main picture | `fetchPriority="high"` |
| `useMemo` everywhere | Measure first |
| 30 icons from a package with 5000 | Import single icons, and check the size of the build |

## Exercises

**Exercise 1.** A page needs 6 seconds to start. The measurement shows: images 3.8 MB, JavaScript 900 kB, 5 requests one after the other, 40 unnecessary renders. In which order do you work?

**Exercise 2.** Why isn't this parallel?

```tsx
function Page() {
  const { data: user } = useQuery(userQuery);
  if (!user) return <Loading />;
  return <Orders />; // loads the orders of the logged-in user with useQuery
}
```

**Exercise 3.** Measure one of your projects with Lighthouse, in an incognito window with the built version (`npm run preview`). What is the first suggestion?

## Solutions

**Exercise 1.** Images, JavaScript, requests, renders. The 40 renders probably take a few milliseconds.

**Exercise 2.** `<Orders />` appears only after the user has been loaded. If the server knows the user from the cookie, the orders don't need this answer. Start both queries in `Page`, or call `queryClient.prefetchQuery(ordersQuery)` there.
