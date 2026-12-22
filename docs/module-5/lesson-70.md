# Lesson 70: Custom hooks

Module 5, Chapter 4. The goal is to take logic out of components and use it again.

## What problem does it solve?

You know how to reuse **UI**: with components. But how do you reuse **logic**, such as "remember this in localStorage" or "is the window small"? If you copy the state and the effect into five components, you have five places with the same bugs.

A **custom hook** is a function that

1. has a name starting with `use`, and
2. calls other hooks.

That is all. There is no special syntax.

## Example 1: `useToggle`

```tsx
// src/useToggle.ts
import { useCallback, useState } from "react";

export function useToggle(initialValue = false) {
  const [isOn, setIsOn] = useState(initialValue);
  const toggle = useCallback(() => setIsOn((current) => !current), []);

  return [isOn, toggle] as const;
}
```

```tsx
// src/ToggleDemo.tsx
import { useToggle } from "./useToggle";

function ToggleDemo() {
  const [isMenuOpen, toggleMenu] = useToggle();
  const [isDark, toggleDark] = useToggle(true);

  return (
    <div>
      <button onClick={toggleMenu}>{isMenuOpen ? "Close" : "Open"} menu</button>
      <button onClick={toggleDark}>{isDark ? "🌙 Dark" : "☀️ Light"}</button>
      {isMenuOpen && <p>Home · Products · Contact</p>}
    </div>
  );
}

export default ToggleDemo;
```

<LiveDemo name="l70-1/ToggleDemo" />

**Two important points:**

- `as const` makes the result a tuple: `readonly [boolean, () => void]`. Without it, TypeScript would allow each element to be either type (Lesson 30).
- **Each call has its own state.** The menu and the theme don't influence each other. A custom hook shares **logic**, not **data**. To share data, use a context.

## Example 2: `useLocalStorage`

```ts
// src/useLocalStorage.ts
import { useEffect, useState } from "react";

export function useLocalStorage<T>(
  key: string,
  initialValue: T,
  isValid: (value: unknown) => value is T,
) {
  const [value, setValue] = useState<T>(() => {
    try {
      const text = localStorage.getItem(key);
      if (text === null) return initialValue;
      const saved: unknown = JSON.parse(text);
      return isValid(saved) ? saved : initialValue;
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      console.error(`Could not save "${key}"`);
    }
  }, [key, value]);

  return [value, setValue] as const;
}
```

```tsx
// src/StorageDemo.tsx
import { useLocalStorage } from "./useLocalStorage";

const isString = (value: unknown): value is string => typeof value === "string";

function StorageDemo() {
  const [name, setName] = useLocalStorage("demo-name", "", isString);

  return (
    <div>
      <label>
        Your name{" "}
        <input value={name} onChange={(event) => setName(event.target.value)} />
      </label>
      <p>Type something and reload the page. It is still there.</p>
    </div>
  );
}

export default StorageDemo;
```

<LiveDemo name="l70-2/StorageDemo" />

- The hook is **generic**. It works with text, numbers and objects.
- `isValid` is a type guard (Lesson 36). Many versions of this hook on the internet simply write `JSON.parse(text) as T`, and then trust data that may be wrong.
- The effect is justified: `localStorage` is outside React.
- For the user of the hook, it looks just like `useState`.

## Example 3: `useDebouncedValue`

In Lesson 61, you wrote the debouncing directly in a component. Now it becomes reusable:

```ts
// src/useDebouncedValue.ts
import { useEffect, useState } from "react";

export function useDebouncedValue<T>(value: T, delay = 500): T {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timerId = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timerId);
  }, [value, delay]);

  return debouncedValue;
}
```

```tsx
// src/DebounceDemo.tsx
import { useState } from "react";
import { useDebouncedValue } from "./useDebouncedValue";

function DebounceDemo() {
  const [text, setText] = useState("");
  const searchText = useDebouncedValue(text, 600);
  const isWaiting = text !== searchText;

  return (
    <div>
      <label>
        Search <input value={text} onChange={(event) => setText(event.target.value)} />
      </label>
      <p>{isWaiting ? "Waiting..." : `Search for: "${searchText}"`}</p>
    </div>
  );
}

export default DebounceDemo;
```

<LiveDemo name="l70-3/DebounceDemo" />

The component is now easy to read. It says **what** happens, and the hook contains **how**.

## Before and after

**Original:**

```tsx
function StatusBar() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  return <p>{isOnline ? "Online" : "Offline"}</p>;
}
```

**Improved:**

```tsx
function StatusBar() {
  const isOnline = useOnlineStatus();
  return <p>{isOnline ? "Online" : "Offline"}</p>;
}
```

**The difference:** the component describes the UI and nothing else. Other components can use `useOnlineStatus` too, and if you find a bug, you fix it once.

## How to design a good hook

| Principle | Example |
| --- | --- |
| **Name it after its purpose** | `useOnlineStatus`, not `useEffectForNetwork` |
| **One job** | `useCart` and `useAuth`, not `useApp` |
| **Return one value directly** | `const isOnline = useOnlineStatus()` |
| **Return two values as a tuple** | `const [isOn, toggle] = useToggle()` |
| **Return three or more as an object** | `const { data, error, reload } = useData()` |
| **Hide the details** | Return `addItem`, not `setItems` |

## When should you write one?

- The same state and effect appear in two or three components.
- A component contains a complicated effect that hides its real purpose.

**Don't write a hook** for a function without hooks inside. `formatPrice(value)` is a normal function. Don't call it `usePrice`.

Avoid hooks such as `useMount(fn)`. They hide the dependencies, and the linter can't help you any more.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| Expecting two components with the same hook to share state | Use a context or lift the state up |
| Naming it `getOnlineStatus` | Without `use`, the linter doesn't check the rules |
| Calling it inside a condition or a click handler | The rules of hooks apply to your own hooks too |

## Exercises

**Exercise 1 (coding).** Write `useOnlineStatus`.

**Exercise 2 (coding).** Write `useCounter(start, { min, max })`, which returns `count`, `increase`, `decrease` and `reset`.

**Exercise 3.** Is `useFullName(firstName, lastName)`, which returns the joined text, a good hook?

## Solutions

**Exercise 1**

```ts
// src/useOnlineStatus.ts
import { useEffect, useState } from "react";

export function useOnlineStatus(): boolean {
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const update = () => setIsOnline(navigator.onLine);

    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  return isOnline;
}
```

**Exercise 2**

```ts
// src/useCounter.ts
import { useState } from "react";

type Limits = { min?: number; max?: number };

export function useCounter(
  start = 0,
  { min = -Infinity, max = Infinity }: Limits = {},
) {
  const [count, setCount] = useState(start);

  return {
    count,
    increase: () => setCount((current) => Math.min(max, current + 1)),
    decrease: () => setCount((current) => Math.max(min, current - 1)),
    reset: () => setCount(start),
  };
}
```

```tsx
// src/TicketCounter.tsx
import { useCounter } from "./useCounter";

function TicketCounter() {
  const { count, increase, decrease, reset } = useCounter(1, { min: 1, max: 5 });

  return (
    <div>
      <button onClick={decrease}>−</button> {count} tickets{" "}
      <button onClick={increase}>+</button>
      <button onClick={reset}>Reset</button>
      <p>You can buy 1 to 5 tickets.</p>
    </div>
  );
}

export default TicketCounter;
```

<LiveDemo name="l70-4/TicketCounter" />

The rules about the limits are inside the hook, so no component can break them.

**Exercise 3.** No. It uses no hooks, so it should be a normal function: `getFullName`.
