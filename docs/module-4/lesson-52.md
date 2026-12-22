# Lesson 52: How state updates really work

Module 4, Chapter 3. The goal is to understand why state sometimes seems to be "one step behind". After this lesson, many strange React bugs will make sense.

## State is a snapshot

```tsx
// src/Snapshot.tsx
import { useState } from "react";

function Snapshot() {
  const [count, setCount] = useState(0);
  const [log, setLog] = useState("Press the button");

  function handleClick() {
    setCount(count + 1);
    setLog(`Directly after setCount, count is still ${count}`);
  }

  return (
    <div>
      <button onClick={handleClick}>Count: {count}</button>
      <p>{log}</p>
    </div>
  );
}

export default Snapshot;
```

<LiveDemo name="l52-1/Snapshot" />

After the first click, the button says 1, but the text says "count is still 0". Why?

**`setCount` doesn't change the variable `count`.** It tells React: "Use this value in the **next** render." In the current render, `count` is a `const` and never changes.

Think of a photo. Each render is a photo of the state at one moment. `setCount` orders a new photo. It doesn't change the one in your hand.

This is the closure from Lesson 16. `handleClick` was created in the render where `count` was 0, so it remembers 0.

### Watch: why three clicks in one handler add only 1

<video controls preload="metadata" playsinline width="100%" poster="/videos/lesson-52-demo-1.jpg" src="/videos/lesson-52-demo-1.mp4"></video>

*No sound. The explanations are written on the screen.*

## Three updates, one result

```tsx
// src/TripleCounter.tsx
import { useState } from "react";

function TripleCounter() {
  const [count, setCount] = useState(0);

  function addThreeWrong() {
    setCount(count + 1);
    setCount(count + 1);
    setCount(count + 1);
  }

  function addThreeCorrect() {
    setCount((current) => current + 1);
    setCount((current) => current + 1);
    setCount((current) => current + 1);
  }

  return (
    <div>
      <p>Count: {count}</p>
      <button onClick={addThreeWrong}>+3 (wrong)</button>
      <button onClick={addThreeCorrect}>+3 (correct)</button>
    </div>
  );
}

export default TripleCounter;
```

<LiveDemo name="l52-2/TripleCounter" />

**In the wrong version**, `count` is 0 in all three lines. We say "make it 1" three times.

**In the correct version**, we give React a function, called an **updater function**. React calls it with the newest value:

| Call | `current` | Result |
| --- | --- | --- |
| First | 0 | 1 |
| Second | 1 | 2 |
| Third | 2 | 3 |

## When do you need the updater function?

**When the new state depends on the old state**, especially if:

- you update several times in one handler,
- the update happens later, in a timer or after `await`.

```tsx
// src/DelayedCounter.tsx
import { useState } from "react";

function DelayedCounter() {
  const [count, setCount] = useState(0);

  function addLater() {
    setTimeout(() => {
      setCount((current) => current + 1);
    }, 1000);
  }

  return <button onClick={addLater}>Add 1 after a second: {count}</button>;
}

export default DelayedCounter;
```

<LiveDemo name="l52-3/DelayedCounter" />

Click it quickly five times. You get 5. With `setCount(count + 1)`, all five timers would remember the same old number, and you would get 1.

For a simple `onClick={() => setCount(count + 1)}`, both forms work. When you are not sure, use the updater function.

**The updater must be pure.** It only calculates and returns the new value. Don't send requests or change other data in it. In development, `StrictMode` calls it twice to find such mistakes.

## Batching: one render for many updates

```tsx
function handleSave() {
  setName("Anna");
  setAge(31);
  setIsSaved(true);
}
```

React doesn't render three times. It collects all updates of the handler and renders **once**. This is called **batching**. It is faster, and the user never sees a half-finished state.

## The same value: no render

If you set the value that is already stored, React skips the work. It compares with `Object.is`, which is almost the same as `===`. That is why a mutated object, which has the same address, doesn't update the screen (Lesson 22).

## A slow initial value

```tsx
const [tasks, setTasks] = useState(loadTasks());
const [tasks, setTasks] = useState(loadTasks);
```

- In the first line, `loadTasks()` runs in **every** render, although the result is needed only once.
- In the second, you give React the function itself, and React calls it only the first time. This is called **lazy initialization**.

We use it in Project 1 to read saved data.

## How do I use the new value immediately?

You need the new value for something else in the same handler. Put it into a variable:

```tsx
function handleAdd() {
  const nextCount = count + 1;
  setCount(nextCount);
  saveToServer(nextCount);
}
```

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `setCount(5); console.log(count);` shows the old value | Normal. The new value arrives in the next render. |
| `await setCount(5)` | The setter doesn't return a promise. This does nothing useful. |
| `setCount(count++)` | `count` is a `const`. Write `setCount(count + 1)`. |
| Calling a setter directly in the component body | This creates an endless loop: "Too many re-renders". Do it in an event handler. |

## Exercises

**Exercise 1.** `count` is 0. What is it after one click?

```tsx
function handleClick() {
  setCount(count + 5);
  setCount((current) => current + 1);
}
```

**Exercise 2.** And here?

```tsx
function handleClick() {
  setCount((current) => current + 1);
  setCount(count + 5);
}
```

**Exercise 3 (coding).** Write a button that shows "Saved!" for two seconds after a click, then shows "Save" again.

## Solutions

**Exercise 1.** 6. First React plans "make it 5", and then the updater receives 5 and returns 6.

**Exercise 2.** 5. The updater gives 1, but the last line replaces it with `0 + 5`.

**Exercise 3**

```tsx
// src/SaveButton.tsx
import { useState } from "react";

function SaveButton() {
  const [isSaved, setIsSaved] = useState(false);

  function handleClick() {
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2000);
  }

  return (
    <button onClick={handleClick} disabled={isSaved}>
      {isSaved ? "Saved!" : "Save"}
    </button>
  );
}

export default SaveButton;
```

<LiveDemo name="l52-4/SaveButton" />

We don't need an updater function here, because `false` doesn't depend on the old value.
