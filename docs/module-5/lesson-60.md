# Lesson 60: useEffect

Module 5, Chapter 1. The goal is to connect a component to the world outside React, and to understand dependency arrays and cleanup.

## What problem does it solve?

React takes care of the screen. But some things are **outside** React: a timer, the title of the browser tab, a chat connection, events of the whole window. You must start them when the component appears, and stop them when it disappears.

You can't do this during the render, because rendering must be pure. You also can't do it in an event handler, because nobody clicked anything.

**`useEffect` runs code after React has updated the screen.** Its purpose is to **synchronize** your component with something outside.

## The three parts

```tsx
useEffect(() => {
  // 1. Setup: start something
  return () => {
    // 2. Cleanup: stop it again
  };
}, [dependency]); // 3. Dependencies: when to do it again
```

## Example 1: a clock

```tsx
// src/Clock.tsx
import { useEffect, useState } from "react";

function Clock() {
  const [time, setTime] = useState(() => new Date());

  useEffect(() => {
    const timerId = setInterval(() => {
      setTime(new Date());
    }, 1000);

    return () => clearInterval(timerId);
  }, []);

  return <p>It is {time.toLocaleTimeString()}</p>;
}

export default Clock;
```

<LiveDemo name="l60-1/Clock" />

**Line by line:**

1. The component renders, and the page shows the time.
2. Then the effect runs. `setInterval` calls a function every 1000 milliseconds and returns a number that identifies the timer.
3. Every second, `setTime` starts a new render.
4. `return () => clearInterval(timerId)` is the cleanup. React calls it when the component disappears.
5. `[]` means: "This effect depends on nothing, so run it only once."

Without the cleanup, the timer would continue forever, even after the user has left the page. This is called a **memory leak**.

## The dependency array

It tells React **when the effect must run again**:

| Code | When does the effect run? |
| --- | --- |
| `useEffect(fn, [])` | After the first render only |
| `useEffect(fn, [a, b])` | After the first render, and whenever `a` or `b` has changed |
| `useEffect(fn)` without an array | After **every** render. This is rarely what you want. |

React compares each dependency with its previous value, using `Object.is` (almost the same as `===`).

**The most important rule: you don't choose the dependencies. Your code does.** Every prop, state or variable of the component that the effect uses must be in the array.

Don't think "When do I want this to run?" Think "What must stay synchronized?"

## Example 2: the title of the tab

```tsx
// src/TabTitle.tsx
import { useEffect, useState } from "react";

function TabTitle() {
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    const oldTitle = document.title;
    document.title = unread > 0 ? `(${unread}) Messages` : "Messages";

    return () => {
      document.title = oldTitle;
    };
  }, [unread]);

  return (
    <div>
      <button onClick={() => setUnread(unread + 1)}>New message</button>
      <button onClick={() => setUnread(0)}>Read all</button>
      <p>Look at the title of this browser tab.</p>
    </div>
  );
}

export default TabTitle;
```

<LiveDemo name="l60-2/TabTitle" />

The effect uses `unread`, so `unread` is a dependency. When it changes, React:

1. renders with the new value,
2. runs the **cleanup of the old effect**,
3. runs the **new effect**.

(In a simple app, React 19 offers an easier way. You can write `<title>Messages</title>` in any component, and React moves it into the head of the page. We use the effect here to see how dependencies work.)

### Watch: the order of effect and cleanup

<video controls preload="metadata" playsinline width="100%" poster="/videos/lesson-60-demo-1.jpg" src="/videos/lesson-60-demo-1.mp4"></video>

*No sound. The explanations are written on the screen.*

## Example 3: events of the window

```tsx
// src/WindowSize.tsx
import { useEffect, useState } from "react";

function WindowSize() {
  const [width, setWidth] = useState(window.innerWidth);

  useEffect(() => {
    function handleResize() {
      setWidth(window.innerWidth);
    }

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return (
    <p>
      The window is {width} pixels wide: {width < 700 ? "small" : "large"}
    </p>
  );
}

export default WindowSize;
```

<LiveDemo name="l60-3/WindowSize" />

Change the size of the browser window to see it. You must remove **the same function** that you added, so it has a name.

## Example 4: connecting to something that changes

A chat component connects to a room. If the user chooses another room, it must leave the old one and enter the new one:

```tsx
// src/ChatRoom.tsx
import { useEffect, useState } from "react";

type ChatRoomProps = { roomId: string; onLog: (line: string) => void };

function ChatRoom({ roomId, onLog }: ChatRoomProps) {
  useEffect(() => {
    onLog(`✅ Connected to "${roomId}"`);
    return () => onLog(`❌ Disconnected from "${roomId}"`);
  }, [roomId, onLog]);

  return <p>You are in the room: {roomId}</p>;
}

function ChatDemo() {
  const [roomId, setRoomId] = useState("general");
  const [isOpen, setIsOpen] = useState(false);
  const [lines, setLines] = useState<string[]>([]);
  const [addLine] = useState(
    () => (line: string) => setLines((current) => [...current, line]),
  );

  return (
    <div>
      <button onClick={() => setIsOpen(!isOpen)}>{isOpen ? "Close" : "Open"} chat</button>
      {["general", "music", "travel"].map((room) => (
        <button key={room} onClick={() => setRoomId(room)} aria-pressed={room === roomId}>
          {room}
        </button>
      ))}
      {isOpen && <ChatRoom roomId={roomId} onLog={addLine} />}
      <ol>
        {lines.map((line, index) => (
          <li key={index}>{line}</li>
        ))}
      </ol>
    </div>
  );
}

export { ChatDemo as default };
```

<LiveDemo name="l60-4/ChatRoom" />

Open the chat, change the room and close it. Each "Connected" has exactly one "Disconnected". That is a correct effect.

(`addLine` is stored in state, so it stays the same function in every render. Otherwise the effect would run again each time. Lesson 68 shows the usual tool for this, `useCallback`.)

## How does it work inside?

1. During the render, React only remembers your effect function and its dependencies.
2. React updates the DOM, and the browser usually paints the page.
3. React compares the dependencies with those of the last render. If something changed, it runs the old cleanup, then the new setup.
4. When the component is removed, it runs the last cleanup.

Each effect is a closure (Lesson 16). It sees the props and state of **its own** render. That is why wrong dependencies lead to old values.

## Effects and the lifecycle

| Phase | What the effect does |
| --- | --- |
| Mount | Setup |
| Update with a changed dependency | Cleanup with the old values, then setup with the new ones |
| Update without a changed dependency | Nothing |
| Unmount | Cleanup |

Try not to think in these phases. Think about one cycle: **start synchronizing, stop synchronizing**. If the cycle is correct, React can repeat it at any time, and everything works.

## Types

The setup function returns nothing or a cleanup function. That's why it **can't be `async`**: an async function returns a promise. The next lesson shows the solution.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| Missing dependencies | Add everything that the effect uses, then solve the consequences |
| An object or function as a dependency, created in each render | The effect runs every time. Create it inside the effect or outside the component. |
| `setState` in an effect without a dependency array | An endless loop: effect → state → render → effect |
| No cleanup for timers, listeners and connections | Return a function that stops them |
| "It runs twice!" | `StrictMode` in development. With a correct cleanup, it does no harm. |

## Exercises

**Exercise 1.** When does each effect run?

```tsx
useEffect(() => console.log("A"), []);
useEffect(() => console.log("B"), [count]);
useEffect(() => console.log("C"));
```

**Exercise 2 (coding).** Write a countdown from 10 to 0 that stops by itself.

**Exercise 3.** What is wrong?

```tsx
useEffect(() => {
  window.addEventListener("keydown", (event) => setKey(event.key));
}, []);
```

## Solutions

**Exercise 1.** A after the first render. B after the first render and when `count` changes. C after every render.

**Exercise 2**

```tsx
// src/Countdown.tsx
import { useEffect, useState } from "react";

function Countdown() {
  const [seconds, setSeconds] = useState(10);

  useEffect(() => {
    if (seconds === 0) return;

    const timerId = setTimeout(() => setSeconds(seconds - 1), 1000);
    return () => clearTimeout(timerId);
  }, [seconds]);

  return (
    <div>
      <p>{seconds === 0 ? "Go!" : seconds}</p>
      <button onClick={() => setSeconds(10)}>Restart</button>
    </div>
  );
}

export default Countdown;
```

<LiveDemo name="l60-5/Countdown" />

Each new value of `seconds` starts one timer for one second. At 0, no new timer starts.

**Exercise 3.** The listener is never removed, so each new mount adds another one. The function has no name, so you couldn't remove it either. Give it a name and return a cleanup, as in `WindowSize`.
