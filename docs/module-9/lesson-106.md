# Lesson 106: The limits of context, and how a store works

Module 9, Chapter 1. The goal is to see the problem that state libraries solve, and to build a tiny one yourself.

## A short reminder

In Lesson 66 we combined a reducer with a context. That works well for many apps. But context has one property that you must know: **when the value changes, every component that reads it renders again**, also if it needs only a small part.

## See the problem

This hook counts how often a component has rendered:

```ts
// src/useRenderCount.ts
import { useEffect, useRef } from "react";

/** Writes the number of renders into the element. Only for learning. */
export function useRenderCount() {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    if (ref.current) {
      ref.current.textContent = String(Number(ref.current.textContent) + 1);
    }
  });

  return ref;
}
```

The effect has no dependency list, so it runs after **each** render. It writes directly into the element, because a state would cause another render.

```tsx
// src/ContextProblem.tsx
import { createContext, use, useState } from "react";
import { useRenderCount } from "./useRenderCount";

type Shop = { userName: string; count: number; addItem: () => void };

const ShopContext = createContext<Shop | null>(null);

function useShop() {
  const shop = use(ShopContext);
  if (!shop) throw new Error("useShop needs a provider");
  return shop;
}

function UserName() {
  const { userName } = useShop();
  const renders = useRenderCount();
  return (
    <p className="card">
      User: {userName}, renders: <b ref={renders}>0</b>
    </p>
  );
}

function CartCount() {
  const { count } = useShop();
  const renders = useRenderCount();
  return (
    <p className="card">
      Items: {count}, renders: <b ref={renders}>0</b>
    </p>
  );
}

function AddButton() {
  const { addItem } = useShop();
  return <button onClick={addItem}>Add an item</button>;
}

function ContextProblem() {
  const [count, setCount] = useState(0);

  return (
    <ShopContext value={{ userName: "Anna", count, addItem: () => setCount((c) => c + 1) }}>
      <AddButton />
      <UserName />
      <CartCount />
    </ShopContext>
  );
}

export default ContextProblem;
```

<LiveDemo name="l106-1/ContextProblem" />

Click a few times. `UserName` renders each time, although the name never changes.

**Is this bad?** For two small components, no. Rendering is fast. It becomes a problem when 200 components read the context, or when the value changes 60 times per second, for example while dragging.

You can split the context into several small ones (Lesson 66). With ten different values, you get ten providers, and the code becomes hard to read.

## The idea of a store

State libraries take another way. The state lives **outside of React**, in a normal object:

```text
              ┌──────────── store ────────────┐
              │ state:     { userName, count } │
              │ listeners: ● ● ●               │
              └──┬──────────┬──────────┬───────┘
     "tell me when it changes"         │
        UserName        CartCount   AddButton
     reads userName    reads count
```

1. A component **subscribes**: "tell me when something changes".
2. It also says **which part** it needs. This function is called a **selector**.
3. After a change, the store asks each selector again. Only components with a **different result** render.

## Build it yourself

A complete store with 25 lines:

```ts
// src/createStore.ts
import { useSyncExternalStore } from "react";

type Listener = () => void;

export type Store<T> = {
  getState: () => T;
  setState: (change: (state: T) => Partial<T>) => void;
  subscribe: (listener: Listener) => () => void;
};

export function createStore<T extends object>(initialState: T): Store<T> {
  let state = initialState;
  const listeners = new Set<Listener>();

  return {
    getState: () => state,
    setState: (change) => {
      state = { ...state, ...change(state) };
      listeners.forEach((listener) => listener());
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export function useStore<T, Part>(store: Store<T>, selector: (state: T) => Part): Part {
  return useSyncExternalStore(store.subscribe, () => selector(store.getState()));
}
```

**Line by line:**

1. `state` is a normal variable. Because of the closure (Lesson 16), only these three functions can reach it.
2. `setState` creates a **new** object and then calls all listeners. It never changes the old object.
3. `subscribe` returns a function that ends the subscription, like an effect.
4. `useSyncExternalStore` is React's official hook for data outside of React. It subscribes, reads the value, and renders again if the value is different (compared with `Object.is`).

```tsx
// src/StoreDemo.tsx
import { createStore, useStore } from "./createStore";
import { useRenderCount } from "./useRenderCount";

const shopStore = createStore({ userName: "Anna", count: 0 });

const addItem = () => shopStore.setState((state) => ({ count: state.count + 1 }));

function UserName() {
  const userName = useStore(shopStore, (state) => state.userName);
  const renders = useRenderCount();
  return (
    <p className="card">
      User: {userName}, renders: <b ref={renders}>0</b>
    </p>
  );
}

function CartCount() {
  const count = useStore(shopStore, (state) => state.count);
  const renders = useRenderCount();
  return (
    <p className="card">
      Items: {count}, renders: <b ref={renders}>0</b>
    </p>
  );
}

function StoreDemo() {
  return (
    <>
      <button onClick={addItem}>Add an item</button>
      <UserName />
      <CartCount />
    </>
  );
}

export default StoreDemo;
```

<LiveDemo name="l106-2/StoreDemo" />

Now only `CartCount` renders. There is also **no provider**: every component can import the store.

You have just built the core of Zustand. Redux works in the same way, with stricter rules for changes.

## The trap: a new object in the selector

```tsx
const user = useStore(shopStore, (state) => ({ name: state.userName })); // ❌
```

This selector creates a **new object with each call**. For `Object.is`, two objects are never equal, so React thinks that the state changes all the time. The console shows `The result of getSnapshot should be cached to avoid an infinite loop`. Then the app stops with `Maximum update depth exceeded`.

Return simple values, or objects that already exist in the state:

```tsx
const name = useStore(shopStore, (state) => state.userName); // ✅
```

You will meet this trap in Zustand too (Lesson 111).

## Context or store?

| | Context | Store with selectors |
| --- | --- | --- |
| Part of React | Yes | A library, or 25 lines |
| Renders | All readers | Only components with a changed result |
| Provider | Needed | Usually not |
| Use outside of components | No | Yes, `store.getState()` |
| Different values in different places | **Yes** | Needs extra work |
| Good for | Theme, language, user | Cart, editor, data that changes often |

Many apps use both. Context isn't bad. It was simply made for another job: transporting a value, not managing it.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| Optimizing before there is a problem | Measure first (Lesson 79) |
| Changing the state directly: `state.count++` | No listener is called. Use `setState` |
| One selector for everything: `(state) => state` | The component renders after each change, like with context |
| A new object or array in the selector | Return simple values |

## Exercises

**Exercise 1.** Add `reset` to the demo: it sets `count` to 0.

**Exercise 2.** Which components render after `setState(() => ({ count: 5 }))`, if `count` is already 5?

**Exercise 3.** Write a component that shows "Free shipping!" as soon as there are 3 items. It should render only when this **answer** changes, not with each item.

## Solutions

**Exercise 1.**

```tsx
const reset = () => shopStore.setState(() => ({ count: 0 }));
```

**Exercise 2.** None. The store creates a new object and calls all listeners, but each selector returns the same value as before.

**Exercise 3.** Put the condition **into the selector**:

```tsx
function ShippingHint() {
  const isFree = useStore(shopStore, (state) => state.count >= 3);
  return isFree ? <p>Free shipping!</p> : null;
}
```

The selector returns `true` or `false`. From 3 to 4 items, the answer stays `true`, so nothing renders.

## Chapter 1 review

**Key takeaways**

- Sort your data first. Most of it belongs to the server, the URL or one component.
- Store everything once, and calculate the rest.
- Context renders all readers. A store with selectors renders only the components that are affected.

**Terminology**

| Term | Meaning |
| --- | --- |
| Global client state | Data that belongs to the app and is needed in many places |
| Store | An object outside of React that keeps the state |
| Subscribe | Ask to be informed about changes |
| Selector | A function that chooses a part of the state |
| Normalized state | Entries stored by id, without copies |

**Knowledge assessment**

1. Where do you keep the page number of a table?
2. Why is `selectedId` better than `selectedProduct`?
3. Which components render when a context value changes?
4. Why must a selector not return a new object?

::: details Show the answers
1. In the URL.
2. There is no copy that can get old.
3. All components that read this context.
4. Two new objects are never equal, so React would render again and again.
:::
