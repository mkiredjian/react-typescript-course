# Lesson 63: useRef

Module 5, Chapter 2. The goal is to remember values without a new render, and to work with HTML elements directly.

## What problem does it solve?

You know two kinds of memory. Now you learn the third:

| | Survives a render? | Causes a render? |
| --- | --- | --- |
| Local variable | No | No |
| State | Yes | **Yes** |
| **Ref** | Yes | **No** |

`useRef` gives you a small box: `{ current: value }`. You can change `current` at any time, and React doesn't notice.

A ref has two uses:

1. **Access to an HTML element**, for example to set the focus.
2. **Remembering something invisible**, such as the id of a timer.

## Use 1: HTML elements

### Example 1: setting the focus

```tsx
// src/FocusInput.tsx
import { useRef } from "react";

function FocusInput() {
  const inputRef = useRef<HTMLInputElement>(null);

  function handleClick() {
    inputRef.current?.focus();
  }

  return (
    <div>
      <input ref={inputRef} aria-label="Name" placeholder="Your name" />
      <button onClick={handleClick}>Put the cursor in the field</button>
    </div>
  );
}

export default FocusInput;
```

<LiveDemo name="l63-1/FocusInput" />

**Step by step:**

1. `useRef<HTMLInputElement>(null)` creates an empty box for an input element.
2. `ref={inputRef}` tells React: "Put the real HTML element into this box."
3. After the first commit, `inputRef.current` is the element.
4. `?.` is needed, because the box is empty before the first commit and after the element is removed. TypeScript reminds you.

React describes **what** is on the page, but "put the cursor here" is an action, not a description. For actions such as focus, scrolling, or playing a video, you need the element itself.

### Example 2: scrolling

```tsx
// src/ScrollDemo.tsx
import { useRef } from "react";

const items = Array.from({ length: 30 }, (_, index) => `Message ${index + 1}`);

function ScrollDemo() {
  const listRef = useRef<HTMLDivElement>(null);

  function scrollTo(position: number) {
    listRef.current?.scrollTo({ top: position, behavior: "smooth" });
  }

  return (
    <div>
      <button onClick={() => scrollTo(0)}>To the top</button>
      <button onClick={() => scrollTo(listRef.current?.scrollHeight ?? 0)}>
        To the bottom
      </button>
      <div ref={listRef} className="card" style={{ height: 120, overflowY: "auto" }}>
        {items.map((item) => (
          <p key={item}>{item}</p>
        ))}
      </div>
    </div>
  );
}

export default ScrollDemo;
```

<LiveDemo name="l63-2/ScrollDemo" />

`Array.from({ length: 30 }, ...)` creates an array with 30 elements.

## Use 2: values that aren't visible

### Example 3: a stopwatch

```tsx
// src/Stopwatch.tsx
import { useEffect, useRef, useState } from "react";

function Stopwatch() {
  const [seconds, setSeconds] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const timerRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    return () => window.clearInterval(timerRef.current);
  }, []);

  function handleStart() {
    setIsRunning(true);
    timerRef.current = window.setInterval(() => {
      setSeconds((current) => current + 0.1);
    }, 100);
  }

  function handleStop() {
    setIsRunning(false);
    window.clearInterval(timerRef.current);
  }

  return (
    <div>
      <p>{seconds.toFixed(1)} s</p>
      <button onClick={handleStart} disabled={isRunning}>
        Start
      </button>
      <button onClick={handleStop} disabled={!isRunning}>
        Stop
      </button>
      <button onClick={() => setSeconds(0)}>Reset</button>
    </div>
  );
}

export default Stopwatch;
```

<LiveDemo name="l63-3/Stopwatch" />

- The seconds are visible, so they are **state**.
- The timer id is needed later to stop the timer, but it is never shown, so it is a **ref**.
- A local variable wouldn't work: after the next render, it would be lost.
- The effect stops the timer if the component disappears while it is running.

(A browser timer isn't perfectly exact. A real stopwatch would compare start and end times.)

## State or ref?

**Is the value used in the JSX?** Then it is state. If not, a ref may be right.

```tsx
const countRef = useRef(0);
return <button onClick={() => countRef.current++}>{countRef.current}</button>;
```

This button always shows 0. The value changes, but React doesn't render again.

**Don't read or write `ref.current` during the render.** Do it in event handlers and effects. A render must be pure, and React wouldn't know that the result depends on the ref.

## How does it work inside?

`useRef(value)` works roughly like `useState({ current: value })` without using the setter. React returns the **same object** in each render. Because the address never changes, React sees no difference.

## Giving a ref to your own component

In React 19, `ref` is a normal prop:

```tsx
// src/SearchPage.tsx
import { useRef } from "react";
import type { ComponentProps } from "react";

function FancyInput(props: ComponentProps<"input">) {
  return <input className="card" {...props} />;
}

function SearchPage() {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div>
      <FancyInput ref={inputRef} aria-label="Search" placeholder="Search..." />
      <button onClick={() => inputRef.current?.select()}>Select the text</button>
    </div>
  );
}

export default SearchPage;
```

<LiveDemo name="l63-4/SearchPage" />

`ComponentProps<"input">` includes `ref`, and `{...props}` passes it on. In React 18 and earlier, you needed `forwardRef` for this. You will still see it in older code.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| Using a ref for visible data | Use state |
| `inputRef.focus()` | `inputRef.current?.focus()` |
| Changing the content of an element that React controls: `ref.current.textContent = ...` | Let React do it, with state |
| `useRef<HTMLInputElement>()` | React 19 types need a start value: `useRef<HTMLInputElement>(null)` |

## Alternatives

- `autoFocus` on an input, if the focus is needed only when it appears.
- A `key`, to create an element again.
- State, whenever the user should see the value.

## Exercises

**Exercise 1.** State or ref: the text of an input that is filtered live, the id of a `setTimeout`, whether a menu is open, a `<video>` element?

**Exercise 2 (coding).** Write a form with an email field. If the user sends an empty field, show an error and put the cursor into the field.

**Exercise 3 (coding).** Show the previous value of a counter next to the current one.

## Solutions

**Exercise 1.** State, ref, state, ref.

**Exercise 2**

```tsx
// src/EmailForm.tsx
import { useRef, useState } from "react";
import type { SubmitEvent } from "react";

function EmailForm() {
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    if (inputRef.current?.value.trim() === "") {
      setError("Please enter your email");
      inputRef.current.focus();
      return;
    }
    setError("");
  }

  return (
    <form onSubmit={handleSubmit}>
      <label>
        Email <input ref={inputRef} name="email" />
      </label>
      <button type="submit">Send</button>
      <p className="error">{error}</p>
    </form>
  );
}

export default EmailForm;
```

<LiveDemo name="l63-5/EmailForm" />

This helps everybody, especially people who use the keyboard or a screen reader.

**Exercise 3.** Your first idea may be a ref, but the value is **visible**, so it is state. Store both together when the counter changes:

```tsx
// src/PreviousCounter.tsx
import { useState } from "react";

function PreviousCounter() {
  const [count, setCount] = useState({ current: 0, previous: 0 });

  function handleAdd() {
    setCount({ current: count.current + 1, previous: count.current });
  }

  return (
    <button onClick={handleAdd}>
      Now: {count.current}, before: {count.previous}
    </button>
  );
}

export default PreviousCounter;
```
