# Lesson 77: Code splitting with lazy and Suspense

Module 6, Chapter 2. The goal is to load code only when the user needs it.

## What problem does it solve?

The build puts all your code into one large file (Lesson 9). A visitor who only wants to read the start page also downloads the admin area, the charts and the text editor. The larger the file, the longer the page is empty, especially on a phone.

**Code splitting** divides the code into several files, called **chunks**. The browser loads each one when it is needed.

Think of a restaurant. The kitchen doesn't bring all dishes on the menu to your table. It brings what you order.

## `lazy` and `Suspense`

```tsx
// src/HeavyChart.tsx
const data = [40, 65, 30, 80, 55];

function HeavyChart() {
  return (
    <svg width="220" height="90" role="img" aria-label="Sales of five months">
      {data.map((value, index) => (
        <rect key={index} x={index * 44} y={90 - value} width="34" height={value} fill="#646cff" />
      ))}
    </svg>
  );
}

export default HeavyChart;
```

```tsx
// src/LazyDemo.tsx
import { lazy, Suspense, useState } from "react";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const HeavyChart = lazy(async () => {
  await wait(1200); // Only for this demo: imitates a slow connection
  return import("./HeavyChart");
});

function LazyDemo() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div>
      <button onClick={() => setIsOpen(!isOpen)}>{isOpen ? "Hide" : "Show"} the chart</button>
      {isOpen && (
        <Suspense fallback={<p>Loading the chart...</p>}>
          <HeavyChart />
        </Suspense>
      )}
    </div>
  );
}

export default LazyDemo;
```

<LiveDemo name="l77-1/LazyDemo" />

Open the chart, hide it and open it again. The second time, it appears immediately, because the code has already been loaded.

**Line by line:**

1. `import("./HeavyChart")` is a **dynamic import**. It looks like a function, loads the file while the program runs, and returns a promise. Vite sees it and creates a separate chunk.
2. `lazy(...)` turns it into a component. Nothing is loaded until React wants to show it for the first time.
3. While the code is loading, the component **suspends**: it says "I'm not ready yet".
4. `Suspense` is the nearest component above that reacts. It shows its `fallback` until everything inside is ready.

Without the demo delay, it is one line:

```tsx
const HeavyChart = lazy(() => import("./HeavyChart"));
```

`lazy` needs a **default export**. For a named export, write:

```tsx
const Chart = lazy(() => import("./charts").then((module) => ({ default: module.Chart })));
```

## What does the build show?

After `npm run build`, you see an additional file:

```text
dist/assets/HeavyChart-Dq3k2f.js    0.52 kB
dist/assets/index-B7xK9a.js       219.10 kB
```

(Names and sizes will differ.) For such a small chart, splitting isn't worth it. For a real chart library with several hundred kilobytes, it is.

## What should you split?

| Good candidates | Not worth it |
| --- | --- |
| **Pages.** This is the most useful place (Module 7). | Buttons, small components |
| Large libraries: charts, maps, editors | Something that everybody sees immediately |
| Areas that few people use: admin, settings | Very small files |

Start with the pages. Often you need nothing else.

## Where to put `Suspense`

**One around everything:** the whole page disappears while a small part is loading.

**One around each part:** the page appears in pieces, and it can look restless.

```tsx
<Header />
<Suspense fallback={<PageSkeleton />}>
  <ProductInfo />
  <Suspense fallback={<p>Loading reviews...</p>}>
    <Reviews />
  </Suspense>
</Suspense>
```

Here the product appears as soon as it is ready, and the reviews may come later.

A **skeleton** is a gray placeholder in the shape of the content. It looks calmer than the word "Loading", and the page doesn't jump when the content arrives.

## Loading can fail

If the connection breaks, the import fails. `Suspense` doesn't handle errors, so combine it with an error boundary:

```tsx
<ErrorBoundary fallback={<p>This part couldn't be loaded.</p>}>
  <Suspense fallback={<p>Loading...</p>}>
    <HeavyChart />
  </Suspense>
</ErrorBoundary>
```

**A typical production problem:** you publish a new version while a user has the old page open. The old page asks for a chunk that no longer exists. A boundary with a "Reload the page" button solves this.

## Loading before the click

You can start loading when the user moves the mouse over the button:

```tsx
const loadChart = () => import("./HeavyChart");
const HeavyChart = lazy(loadChart);

<button onPointerEnter={loadChart} onClick={() => setIsOpen(true)}>
  Show the chart
</button>;
```

The browser loads the file only once. When the click comes, the chart is often already there.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| Calling `lazy` inside a component | Call it at the top level. Otherwise the state is lost in each render. |
| No `Suspense` above | React reports an error, or the whole page waits |
| Splitting into dozens of tiny chunks | Many small requests are slower. Start with pages. |
| Also importing the file normally somewhere | Then it lands in the main file again |

## Exercises

**Exercise 1.** Which parts of an online shop would you split: product list, checkout, admin area, search field, 3D view of a product?

**Exercise 2 (coding).** Write a component with three buttons, where each one opens a lazy page. Use one `Suspense`.

## Solutions

**Exercise 1.** The checkout, the admin area and the 3D view. Almost everybody sees the product list and the search field immediately.

**Exercise 2**

```tsx
const pages = {
  home: lazy(() => import("./HomePage")),
  products: lazy(() => import("./ProductsPage")),
  contact: lazy(() => import("./ContactPage")),
};

function App() {
  const [page, setPage] = useState<keyof typeof pages>("home");
  const Page = pages[page];

  return (
    <>
      {(Object.keys(pages) as (keyof typeof pages)[]).map((name) => (
        <button key={name} onClick={() => setPage(name)}>
          {name}
        </button>
      ))}
      <Suspense fallback={<p>Loading...</p>}>
        <Page />
      </Suspense>
    </>
  );
}
```

`Page` starts with a capital letter, so React treats it as a component. In Module 7, React Router does this work for you.
