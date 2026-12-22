# Lesson 68: useCallback and memo

Module 5, Chapter 3. The goal is to skip unnecessary renders of slow components.

## What problem do they solve?

When a parent renders, all its children render too (Lesson 59). For a slow child, you may want to skip this. You need two tools **together**:

- **`memo`** wraps a component: "Skip the render if all props are the same as before."
- **`useCallback`** keeps a function the same between renders.

Why the second one? A function that you create in a component is a **new** function each time:

```js
const a = () => "hi";
const b = () => "hi";

console.log(a === b);
```

Expected output:

```text
false
```

If you pass such a function to a component with `memo`, the props are always different, and `memo` never skips anything.

## Example 1: `memo` alone

```tsx
// src/MemoDemo.tsx
import { memo, useState } from "react";

function wasteTime(milliseconds: number) {
  const end = performance.now() + milliseconds;
  while (performance.now() < end) {
    // Imitates a slow component
  }
}

const SlowChart = memo(function SlowChart({ value }: { value: number }) {
  wasteTime(150);
  return <p>📊 Slow chart for {value}</p>;
});

function MemoDemo() {
  const [value, setValue] = useState(1);
  const [text, setText] = useState("");

  return (
    <div>
      <label>
        Fast typing{" "}
        <input value={text} onChange={(event) => setText(event.target.value)} />
      </label>
      <button onClick={() => setValue(value + 1)}>New chart (slow)</button>
      <SlowChart value={value} />
    </div>
  );
}

export default MemoDemo;
```

<LiveDemo name="l68-1/MemoDemo" />

Typing is fast, because `value` doesn't change and `SlowChart` is skipped. Without `memo`, each letter would take at least 150 ms.

## Example 2: `memo` with `useCallback`

```tsx
// src/CallbackDemo.tsx
import { memo, useCallback, useState } from "react";

type RowProps = {
  id: number;
  isSelected: boolean;
  onSelect: (id: number) => void;
};

const Row = memo(function Row({ id, isSelected, onSelect }: RowProps) {
  return (
    <button onClick={() => onSelect(id)} aria-pressed={isSelected}>
      Row {id}
    </button>
  );
});

const ids = Array.from({ length: 12 }, (_, index) => index + 1);

function CallbackDemo() {
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  const handleSelect = useCallback((id: number) => {
    setSelectedIds((current) =>
      current.includes(id) ? current.filter((i) => i !== id) : [...current, id],
    );
  }, []);

  return (
    <div>
      {ids.map((id) => (
        <Row
          key={id}
          id={id}
          isSelected={selectedIds.includes(id)}
          onSelect={handleSelect}
        />
      ))}
      <p>{selectedIds.length} selected</p>
    </div>
  );
}

export default CallbackDemo;
```

<LiveDemo name="l68-2/CallbackDemo" />

**Three details make it work:**

1. `useCallback(fn, [])` returns the same function in each render.
2. The **updater function** `(current) => ...` means that we don't use `selectedIds` directly. So it isn't a dependency, and the array can stay empty.
3. `Row` receives only the props it needs. `isSelected` changes for one row only, so only that row renders.

With `[selectedIds]` as a dependency, the function would be new after each click, and all rows would render again.

## Example 3: a function as a dependency

Here `useCallback` is useful without `memo`. The effect in Lesson 60 needed a stable function:

```tsx
// src/StableLog.tsx
import { useCallback, useEffect, useState } from "react";

function Room({ name, onLog }: { name: string; onLog: (text: string) => void }) {
  useEffect(() => {
    onLog(`Entered ${name}`);
  }, [name, onLog]);

  return <p>Room: {name}</p>;
}

function StableLog() {
  const [name, setName] = useState("Kitchen");
  const [log, setLog] = useState<string[]>([]);

  const addLog = useCallback((text: string) => {
    setLog((current) => [...current, text]);
  }, []);

  return (
    <div>
      <button onClick={() => setName(name === "Kitchen" ? "Garden" : "Kitchen")}>
        Change room
      </button>
      <Room name={name} onLog={addLog} />
      <p>{log.join(" → ")}</p>
    </div>
  );
}

export default StableLog;
```

<LiveDemo name="l68-3/StableLog" />

Without `useCallback`, `addLog` would be new in every render: the effect runs, changes the log, causes a render, creates a new function, and runs again. An endless loop.

## `useMemo` and `useCallback` compared

```tsx
const handleClick = useCallback(() => save(id), [id]);
const handleClick = useMemo(() => () => save(id), [id]);
```

Both lines do the same thing. `useMemo` remembers the **result** of a function, and `useCallback` remembers the **function itself**.

## When should you use them?

| Situation | Useful? |
| --- | --- |
| `onClick={handleClick}` on a normal `<button>` | No. HTML elements don't use `memo`. |
| A function for a component with `memo` | Yes |
| A function as a dependency of an effect | Yes, or create it inside the effect |
| A function that a custom hook returns | Often, because you don't know how others use it |
| "Just to be safe" everywhere | No |

One prop that changes in each render makes `memo` useless. Typical culprits are `style={{ ... }}`, `items={list.filter(...)}`, `onClick={() => ...}` and `children`.

**Remember the React Compiler from the last lesson.** If your project uses it, you rarely need these tools.

## Often better: a different structure

Before you add `memo`, try to move the state. **Original:**

```tsx
function Page() {
  const [text, setText] = useState("");
  return (
    <>
      <input value={text} onChange={(e) => setText(e.target.value)} />
      <SlowChart />
    </>
  );
}
```

**Improved:**

```tsx
function Page() {
  return (
    <>
      <TextField />
      <SlowChart />
    </>
  );
}
```

**The difference:** the state now lives in `TextField`. Typing renders only this small component, and `Page` and `SlowChart` are never touched. No memoization is needed.

## How does `memo` work inside?

React keeps the old props. Before a render that the parent caused, it compares each prop with `Object.is`. If all are the same, it uses the last result. A change of the component's **own state** or of a context still causes a render.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `memo` with new functions or objects as props | Make them stable, or leave out `memo` |
| `useCallback` without dependencies that it uses | The function works with old values |
| `memo` on every component | Measure first |

## Exercises

**Exercise 1.** Why does `memo` not help here?

```tsx
<SlowChart value={value} style={{ color: "red" }} />
```

**Exercise 2.** Which dependencies does this need?

```tsx
const handleSave = useCallback(() => {
  saveProfile(userId, name);
}, []);
```

## Solutions

**Exercise 1.** `style` is a new object in each render. Move it outside the component: `const chartStyle = { color: "red" };`.

**Exercise 2.** `[userId, name]`. With an empty array, the function would always save the values of the first render. This is a stale closure (Lesson 16).
