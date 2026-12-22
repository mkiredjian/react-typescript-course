# Lesson 79: Finding and fixing slow renders

Module 6, Chapter 3. The goal is to improve performance with a method, not with guesses.

## The most important rule

**Measure first.** Most React apps are fast enough without any optimization. Optimized code is harder to read, so you need a good reason.

And ask **what** is slow. There are two different problems:

| Problem | Signs | Solutions |
| --- | --- | --- |
| **Slow loading** | The first page takes long | Code splitting (Lesson 77), smaller images, fewer libraries |
| **Slow interaction** | Typing or clicking feels sticky | This lesson |

## Step 1: measure

**React Developer Tools, Profiler:**

1. Open the developer tools and choose the **Profiler** tab.
2. In its settings, switch on "Record why each component rendered while profiling".
3. Press the record button, do the slow action, and stop.
4. Look at the chart. Wide yellow bars took the longest time. Gray components didn't render.
5. Click a component to see **why** it rendered.

**Two things to remember:**

- Development is much slower than production. `StrictMode` also renders everything twice. Judge the real speed with a production build.
- Your computer is faster than your users' phones. In the **Performance** tab of the browser, you can slow down the processor.

## Step 2: understand why it renders

A component renders if its state, its parent or a context changes (Lesson 59). The usual problem is this: **state lives too high**, so a small change renders a large part of the page.

## Step 3: fix it, starting with the simplest solution

The demos below contain a slow component that needs 100 ms:

```tsx
// src/SlowPart.tsx
function SlowPart() {
  const end = performance.now() + 100;
  while (performance.now() < end) {
    // Imitates a slow component
  }
  return <p>🐢 I need 100 ms</p>;
}

export default SlowPart;
```

### Solution A: move the state down

**Original:**

```tsx
// src/Original.tsx
import { useState } from "react";
import SlowPart from "./SlowPart";

function Original() {
  const [text, setText] = useState("");

  return (
    <div>
      <label>
        Slow typing{" "}
        <input value={text} onChange={(event) => setText(event.target.value)} />
      </label>
      <SlowPart />
    </div>
  );
}

export default Original;
```

<LiveDemo name="l79-1/Original" />

Each letter renders `Original` and therefore `SlowPart`.

**Improved:**

```tsx
// src/MovedDown.tsx
import { useState } from "react";
import SlowPart from "./SlowPart";

function TextField() {
  const [text, setText] = useState("");
  return (
    <label>
      Fast typing{" "}
      <input value={text} onChange={(event) => setText(event.target.value)} />
    </label>
  );
}

function MovedDown() {
  return (
    <div>
      <TextField />
      <SlowPart />
    </div>
  );
}

export default MovedDown;
```

<LiveDemo name="l79-2/MovedDown" />

**The difference:** only `TextField` renders. We didn't need any special tool.

### Watch: which components render?

<video controls preload="metadata" playsinline width="100%" poster="/videos/lesson-79-demo-1.jpg" src="/videos/lesson-79-demo-1.mp4"></video>

*No sound. The explanations are written on the screen.*

### Solution B: pass the slow part as `children`

Sometimes the state must be in a component **around** the slow part:

```tsx
// src/WithChildren.tsx
import { useState } from "react";
import type { ReactNode } from "react";
import SlowPart from "./SlowPart";

function ColorBox({ children }: { children: ReactNode }) {
  const [color, setColor] = useState("#646cff");

  return (
    <div style={{ borderLeft: `6px solid ${color}`, paddingLeft: 10 }}>
      <label>
        Color{" "}
        <input
          type="color"
          value={color}
          onChange={(event) => setColor(event.target.value)}
        />
      </label>
      {children}
    </div>
  );
}

function WithChildren() {
  return (
    <ColorBox>
      <SlowPart />
    </ColorBox>
  );
}

export default WithChildren;
```

<LiveDemo name="l79-3/WithChildren" />

`<SlowPart />` was created in `WithChildren`, which doesn't render again. `ColorBox` receives the **same** `children` as before, and React skips them.

This often surprises people: a component inside another one doesn't always render with it. What matters is **who created the element**.

### Solution C: `memo`, `useCallback` and `useMemo`

If A and B aren't possible, use the tools from Lessons 67 and 68. Remember the three conditions:

1. The component is wrapped in `memo`.
2. **All** its props are stable.
3. You have measured that it helps.

### Solution D: React Compiler

It does the work of C automatically. To add it to an existing Vite project, follow the current instructions on [react.dev](https://react.dev/learn/react-compiler/installation), because the setup depends on your versions. For a new project, choose the template `react-compiler-ts`.

### Solution E: do less

- Show fewer elements at once (next lesson).
- Calculate on the server.
- Defer the slow part with `useDeferredValue` (Lesson 78).

## Context and performance

Every component that reads a context renders when its value changes. If that is a problem:

1. **Split the context.** Separate data that changes often from data that changes rarely.
2. **Separate state and functions**, as in Lesson 66.
3. **Make the value stable** with `useMemo`.
4. For data that changes very often, use a library such as Zustand (Module 9). There, a component can listen to a small part of the state.

## A checklist

| Question | If yes |
| --- | --- |
| Is the state higher than necessary? | Move it down |
| Does a wrapper with state surround slow content? | Use `children` |
| Is there a slow calculation? | `useMemo` |
| Does a slow component receive the same props? | `memo` |
| Are there hundreds of rows? | Pages or virtualization |
| Does typing wait for a slow list? | `useDeferredValue` |

## `StrictMode` again

`StrictMode` makes development slower, because it renders twice. Don't remove it to "improve performance". It has no effect in production, and it finds real bugs.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| Judging speed in development mode | Use `npm run build` and `npm run preview` |
| Counting renders instead of measuring time | 50 renders of 0.1 ms are no problem |
| `memo` everywhere | More code, often without any effect |

## Exercises

**Exercise 1.** A page has a clock that changes every second. The whole page feels slow. What is the first thing you check?

**Exercise 2.** Which solution fits: a `Page` component stores the scroll position in state and contains a large chart?

## Solutions

**Exercise 1.** Whether the state of the clock is in the page component. Move it into its own `Clock` component, so that only this renders every second.

**Exercise 2.** Move the scroll position into the component that shows it (A). If the state must surround the chart, pass the chart as `children` (B).
