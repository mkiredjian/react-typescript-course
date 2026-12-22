# Lesson 78: Suspense for data, and transitions

Module 6, Chapter 2. The goal is to understand how modern React handles waiting. This lesson also reviews Chapter 2.

## Suspense for data

`Suspense` can wait for data as well as code. The function `use` reads a promise:

```ts
// src/reviews.ts
export type Review = { id: number; text: string; stars: number };

const reviews: Record<number, Review[]> = {
  1: [
    { id: 1, text: "Great laptop!", stars: 5 },
    { id: 2, text: "A bit loud", stars: 3 },
  ],
  2: [{ id: 3, text: "Small and good", stars: 4 }],
};

async function loadReviews(productId: number): Promise<Review[]> {
  await new Promise((resolve) => setTimeout(resolve, 1000));
  const result = reviews[productId];
  if (result === undefined) throw new Error("No reviews for this product");
  return result;
}

const cache = new Map<number, Promise<Review[]>>();

export function fetchReviews(productId: number): Promise<Review[]> {
  let promise = cache.get(productId);
  if (promise === undefined) {
    promise = loadReviews(productId);
    cache.set(productId, promise);
  }
  return promise;
}
```

```tsx
// src/ReviewsDemo.tsx
import { Suspense, use, useState } from "react";
import { ErrorBoundary } from "react-error-boundary";
import { fetchReviews } from "./reviews";

function Reviews({ productId }: { productId: number }) {
  const reviews = use(fetchReviews(productId));

  return (
    <ul>
      {reviews.map((review) => (
        <li key={review.id}>
          {"★".repeat(review.stars)} {review.text}
        </li>
      ))}
    </ul>
  );
}

function ReviewsDemo() {
  const [productId, setProductId] = useState(1);

  return (
    <div>
      <button onClick={() => setProductId(1)}>Laptop</button>
      <button onClick={() => setProductId(2)}>Mouse</button>
      <button onClick={() => setProductId(3)}>Unknown</button>

      <ErrorBoundary
        fallbackRender={({ error }) => (
          <p role="alert">{error instanceof Error ? error.message : "Error"}</p>
        )}
        resetKeys={[productId]}
      >
        <Suspense fallback={<p>Loading reviews...</p>}>
          <Reviews productId={productId} />
        </Suspense>
      </ErrorBoundary>
    </div>
  );
}

export default ReviewsDemo;
```

<LiveDemo name="l78-1/ReviewsDemo" />

Look at `Reviews`: there is no loading state, no error state and no effect. It simply uses the data.

- While the promise is **pending**, `Suspense` shows the fallback.
- If it is **rejected**, the error boundary shows the message.
- When it is **fulfilled**, `use` returns the value.

### The important condition: a cache

`use` needs **the same promise** in each render. If you write `use(loadReviews(productId))`, each render creates a new promise. React waits, renders again, gets another new promise and waits again, forever.

That is why `fetchReviews` stores the promises in a `Map`. This simple cache never forgets anything, which also means that it never loads fresh data and remembers failures. A real cache is much more work, so **use a library in real projects**. TanStack Query offers `useSuspenseQuery` for this style (Module 8).

## Urgent and less urgent updates

Imagine a search field above a long list. Two things must happen after a key press:

1. The letter must appear in the field, **immediately**.
2. The list must be filtered. This may take a moment.

Normally React does both in one step, and the field waits for the slow list. You type, and nothing happens. **Transitions** separate the two.

### `useDeferredValue`: let a slow part follow later

```tsx
// src/DeferredDemo.tsx
import { memo, useDeferredValue, useState } from "react";

function SlowItem({ text }: { text: string }) {
  const end = performance.now() + 1;
  while (performance.now() < end) {
    // Imitates a slow component: 1 ms for each item
  }
  return <li>{text}</li>;
}

const SlowList = memo(function SlowList({ search }: { search: string }) {
  return (
    <ul style={{ maxHeight: 120, overflowY: "auto" }}>
      {Array.from({ length: 200 }, (_, index) => (
        <SlowItem key={index} text={`Result ${index + 1} for "${search}"`} />
      ))}
    </ul>
  );
});

function DeferredDemo() {
  const [search, setSearch] = useState("");
  const [isOn, setIsOn] = useState(true);
  const deferredSearch = useDeferredValue(search);
  const listSearch = isOn ? deferredSearch : search;

  return (
    <div>
      <label>
        <input
          type="checkbox"
          checked={isOn}
          onChange={(event) => setIsOn(event.target.checked)}
        />{" "}
        Use useDeferredValue
      </label>
      <p>
        <label>
          Search{" "}
          <input value={search} onChange={(event) => setSearch(event.target.value)} />
        </label>
      </p>
      <div style={{ opacity: search === listSearch ? 1 : 0.5 }}>
        <SlowList search={listSearch} />
      </div>
    </div>
  );
}

export default DeferredDemo;
```

<LiveDemo name="l78-2/DeferredDemo" />

Type quickly, first with the checkbox on, then off. The list needs about 200 ms. Without deferring, the field stops for each letter.

**How it works:**

1. After a key press, `deferredSearch` still has the **old** value. React renders the field immediately. `SlowList` receives the same prop as before, and `memo` skips it.
2. Then React renders the list with the new value **in the background**.
3. If another key is pressed meanwhile, React stops this work and starts again with the newest text.

Without `memo`, the list would render in both steps, and you would win nothing.

This is different from debouncing (Lesson 61). Debouncing always waits a fixed time. `useDeferredValue` waits only as long as the computer needs. For requests to a server, debouncing is still the right tool.

### `useTransition`: mark an update as "not urgent"

```tsx
// src/TransitionDemo.tsx
import { Suspense, use, useState, useTransition } from "react";
import { fetchReviews } from "./reviews";

function ReviewCount({ productId }: { productId: number }) {
  const reviews = use(fetchReviews(productId));
  return (
    <p>
      Product {productId} has {reviews.length} review(s).
    </p>
  );
}

function TransitionDemo() {
  const [productId, setProductId] = useState(1);
  const [isPending, startTransition] = useTransition();

  function handleChange(id: number) {
    startTransition(() => {
      setProductId(id);
    });
  }

  return (
    <div>
      <button onClick={() => handleChange(1)}>Product 1</button>
      <button onClick={() => handleChange(2)}>Product 2</button>
      <div style={{ opacity: isPending ? 0.5 : 1 }}>
        <Suspense fallback={<p>First loading...</p>}>
          <ReviewCount productId={productId} />
        </Suspense>
      </div>
      {isPending && <p>Updating...</p>}
    </div>
  );
}

export default TransitionDemo;
```

<LiveDemo name="l78-3/TransitionDemo" />

If the products were already loaded in the demo above, reload the page and start with this one.

**The difference to the first example:** with a transition, the **old content stays visible** while the new one is loading. The page doesn't jump to "Loading...". `isPending` tells you that something is happening in the background.

| | `useTransition` | `useDeferredValue` |
| --- | --- | --- |
| You control | The update, `setState` | Only the value, for example a prop |
| Tells you that it is waiting | `isPending` | Compare the old and new value |
| Typical use | Changing tabs or pages | A slow list under a search field |

**Never put the text of an input into a transition.** The text must appear immediately.

### Transitions with async functions

In React 19, the function may be `async`. React then keeps `isPending` true until it has finished, and errors go to the nearest error boundary:

```tsx
startTransition(async () => {
  await saveOrder(order);
});
```

These functions are called **actions**. Module 11 uses them for forms.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| Creating the promise during the render | Use a cache or a library |
| `use` inside `try/catch` | Not allowed. Use an error boundary. |
| `useDeferredValue` without `memo` | The slow part renders anyway |
| Transitions for everything | Only for updates that are noticeably slow |

## Exercises

**Exercise 1.** `Suspense` with fallback, or a transition? a) The very first loading of a page. b) Changing from tab "Info" to tab "Reviews".

**Exercise 2.** Why is `use(fetch("/api"))` directly in a component wrong?

## Solutions

**Exercise 1.** a) The fallback, because there is nothing else to show yet. b) A transition, so the old tab stays visible.

**Exercise 2.** Each render starts a new request and creates a new promise, so the component never finishes. Also, `fetch` gives you a response, not the data.

## Chapter 2 review

**Key takeaways**

- A portal changes the place in the DOM, not in the React tree.
- Use the native `<dialog>` for dialogs.
- Error boundaries catch errors while rendering, not in event handlers.
- `lazy` loads code later. `Suspense` shows a fallback while something isn't ready.
- Transitions keep the page responsive while slow work happens.

**Terminology**

| Term | Meaning |
| --- | --- |
| Portal | Shows content in another place of the page |
| Error boundary | Catches errors from the components below |
| Fallback | What is shown instead |
| Chunk | A separate file of the build |
| Suspend | A component says that it isn't ready |
| Transition | An update that isn't urgent |

**Knowledge assessment**

1. A click inside a portal: do the React parents receive the event?
2. Who handles a failed `import()`?
3. Why does `use` need a cache?
4. What stays on the screen during a transition?

::: details Show the answers
1. Yes. Events follow the React tree.
2. The nearest error boundary.
3. It must receive the same promise in each render.
4. The old content.
:::
