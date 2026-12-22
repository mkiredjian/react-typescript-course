# Lesson 62: You might not need an effect

Module 5, Chapter 1. The goal is to recognize effects that you should delete. Unnecessary effects are one of the most common problems in React code. This lesson also reviews Chapter 1.

## The question to ask

**"Am I synchronizing with something outside React?"**

- **Yes** (a timer, the browser, a server, a map library): an effect is correct.
- **No** (calculating data, reacting to a click): you don't need an effect.

An unnecessary effect makes the code slower and harder to follow, because React renders once with old data and then again.

## Case 1: calculating data

**Original:**

```tsx
const [items, setItems] = useState<Item[]>([]);
const [total, setTotal] = useState(0);

useEffect(() => {
  setTotal(items.reduce((sum, item) => sum + item.price, 0));
}, [items]);
```

**Improved:**

```tsx
const [items, setItems] = useState<Item[]>([]);
const total = items.reduce((sum, item) => sum + item.price, 0);
```

**The difference:** in the original, React first renders with the wrong total, runs the effect, and renders again. In the improved version, the total is always correct, and there is less code.

## Case 2: reacting to an event

**Original:**

```tsx
const [isSubmitted, setIsSubmitted] = useState(false);

useEffect(() => {
  if (isSubmitted) sendOrder(cart);
}, [isSubmitted, cart]);
```

**Improved:**

```tsx
function handleSubmit() {
  sendOrder(cart);
}
```

**The difference:** the original sends the order again if `cart` changes later. The order is sent **because the user clicked**, so the code belongs in the event handler.

Ask yourself **why** the code should run:

| Because... | Then use |
| --- | --- |
| the user did something | An event handler |
| the component is visible on the screen | An effect |

## Case 3: resetting state

**Original:**

```tsx
useEffect(() => {
  setComment("");
}, [productId]);
```

**Improved:**

```tsx
<ProductPage key={productId} productId={productId} />
```

**The difference:** the key resets **all** state inside, without an extra render that shows the old comment for a moment.

## Case 4: chains of effects

```tsx
useEffect(() => { if (card) setCount(count + 1); }, [card]);
useEffect(() => { if (count > 3) setRound(round + 1); }, [count]);
useEffect(() => { if (round > 5) setIsGameOver(true); }, [round]);
```

Each effect starts the next one. That means several renders, and it is very hard to follow. Calculate what you can (`const isGameOver = round > 5`), and change the rest together in the event handler.

## Case 5: telling the parent

**Original:**

```tsx
useEffect(() => {
  onChange(isOn);
}, [isOn, onChange]);
```

**Improved:**

```tsx
function handleClick() {
  const nextIsOn = !isOn;
  setIsOn(nextIsOn);
  onChange(nextIsOn);
}
```

**The difference:** both updates happen together, in one render. Often it is even better to lift the state up, so the parent owns it completely.

## A complete comparison

```tsx
// src/ProductSearch.tsx
import { useState } from "react";

const products = [
  { id: 1, name: "Laptop", price: 900 },
  { id: 2, name: "Laptop bag", price: 40 },
  { id: 3, name: "Mouse", price: 20 },
];

function ProductSearch() {
  const [search, setSearch] = useState("");
  const [maxPrice, setMaxPrice] = useState(1000);

  const visible = products.filter(
    (product) =>
      product.name.toLowerCase().includes(search.toLowerCase()) &&
      product.price <= maxPrice,
  );
  const average =
    visible.length === 0
      ? 0
      : visible.reduce((sum, product) => sum + product.price, 0) / visible.length;

  return (
    <div>
      <label>
        Search <input value={search} onChange={(e) => setSearch(e.target.value)} />
      </label>
      <p>
        <label>
          Up to ${maxPrice}{" "}
          <input
            type="range"
            min={0}
            max={1000}
            step={10}
            value={maxPrice}
            onChange={(e) => setMaxPrice(Number(e.target.value))}
          />
        </label>
      </p>
      <p>
        {visible.map((product) => product.name).join(", ") || "Nothing found"} (average: $
        {average.toFixed(0)})
      </p>
    </div>
  );
}

export default ProductSearch;
```

<LiveDemo name="l62-1/ProductSearch" />

Two states, two calculations and no effects. Many beginners would write this with four states and two effects.

## When an effect uses a value but shouldn't react to it

Sometimes an effect needs the newest value of something, but a change of that value must not restart it. Imagine a page visit that you want to log together with the number of items in the cart:

```tsx
useEffect(() => {
  logVisit(url, cartCount);
}, [url, cartCount]);
```

This logs a "visit" each time the cart changes, which is wrong. If you leave out `cartCount`, the linter complains, and rightly so.

Since React 19.2, there is `useEffectEvent` for this:

```tsx
// src/VisitLogger.tsx
import { useEffect, useEffectEvent, useState } from "react";

const pages = ["/home", "/products", "/contact"];

type LoggerProps = {
  url: string;
  cartCount: number;
  onLog: (text: string) => void;
};

function Logger({ url, cartCount, onLog }: LoggerProps) {
  const logVisit = useEffectEvent((visitedUrl: string) => {
    onLog(`Visited ${visitedUrl} with ${cartCount} items in the cart`);
  });

  useEffect(() => {
    logVisit(url);
  }, [url]);

  return null;
}

function VisitLogger() {
  const [url, setUrl] = useState(pages[0]);
  const [cartCount, setCartCount] = useState(0);
  const [log, setLog] = useState<string[]>([]);

  return (
    <div>
      {pages.map((page) => (
        <button key={page} onClick={() => setUrl(page)} aria-pressed={page === url}>
          {page}
        </button>
      ))}
      <button onClick={() => setCartCount(cartCount + 1)}>Cart: {cartCount} (+1)</button>
      <Logger
        url={url}
        cartCount={cartCount}
        onLog={(text) => setLog((current) => [...current, text])}
      />
      <ul>
        {log.map((text, index) => (
          <li key={index}>{text}</li>
        ))}
      </ul>
    </div>
  );
}

export default VisitLogger;
```

<LiveDemo name="l62-2/VisitLogger" />

Add items to the cart: nothing is logged. Change the page: the log contains the newest cart count.

An **effect event** always sees the newest values, but it isn't a dependency. Call it only from effects, never during the render or from a click handler. And don't use it just to silence the linter.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| An effect that only calls a setter with calculated data | Calculate it during the render |
| Sending data in an effect after a click | Use the event handler |
| `// eslint-disable-next-line` above the dependencies | The linter has found a real problem. Change the code. |

## Exercises

**Exercise 1.** Which of these need an effect?

- a) Showing the full name from the first and last name.
- b) Starting a video player from another library.
- c) Saving a form after a click on "Save".
- d) Closing a menu when the user presses Escape anywhere on the page.
- e) Sorting a list.

**Exercise 2.** Improve this code:

```tsx
const [email, setEmail] = useState("");
const [isValid, setIsValid] = useState(false);

useEffect(() => {
  setIsValid(email.includes("@"));
}, [email]);
```

## Solutions

**Exercise 1.** b) and d). Both connect to something outside React. a) and e) are calculations, and c) is an event.

**Exercise 2.** `const isValid = email.includes("@");`. The second state and the effect disappear.

## Chapter 1 review

**Key takeaways**

- Trigger, render, commit. Rendering must be pure.
- A component renders when its state changes or its parent renders.
- An effect synchronizes with something outside React.
- Dependencies are everything that the effect uses.
- The cleanup stops what the setup started.
- Most data can be calculated, without an effect.

**Terminology**

| Term | Meaning |
| --- | --- |
| Mount / unmount | A component appears / is removed |
| Commit | React changes the DOM |
| Dependency | A value that an effect uses |
| Cleanup | The function that an effect returns |
| Race condition | A bug that depends on which answer arrives first |
| Debounce | Waiting until the user pauses |

**Knowledge assessment**

1. When does the cleanup run?
2. What happens if an effect with `[]` uses a prop that later changes?
3. Why can't an effect function be `async`?
4. Why does an effect run twice in development?

::: details Show the answers
1. Before the effect runs again, and when the component is removed.
2. The effect keeps using the old value. The dependency is missing.
3. It would return a promise, but React expects a cleanup function or nothing.
4. `StrictMode` checks that your cleanup works.
:::
