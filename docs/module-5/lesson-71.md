# Lesson 71: Custom hooks in practice, and a mini-project

Module 5, Chapter 4. The goal is to combine all hooks in a small, complete app. This lesson completes Module 5.

## Hooks can use other hooks

The real power appears when you put small hooks together. Here is a general hook for loading data. It contains everything from Lesson 61:

```ts
// src/useAsyncData.ts
import { useCallback, useEffect, useState } from "react";

type AsyncState<T> =
  | { status: "loading" }
  | { status: "success"; data: T }
  | { status: "error"; message: string };

export function useAsyncData<T>(load: () => Promise<T>) {
  const [state, setState] = useState<AsyncState<T>>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let isCurrent = true;

    load().then(
      (data) => {
        if (isCurrent) setState({ status: "success", data });
      },
      (error: unknown) => {
        const message = error instanceof Error ? error.message : "Unknown error";
        if (isCurrent) setState({ status: "error", message });
      },
    );

    return () => {
      isCurrent = false;
    };
  }, [load, attempt]);

  const reload = useCallback(() => {
    setState({ status: "loading" });
    setAttempt((current) => current + 1);
  }, []);

  return { state, reload };
}
```

```tsx
// src/QuoteDemo.tsx
import { useAsyncData } from "./useAsyncData";

let calls = 0;

async function loadTip(): Promise<string> {
  await new Promise((resolve) => setTimeout(resolve, 700));
  calls++;
  if (calls % 2 === 1) throw new Error("The server didn't answer");
  return "Small components are easier to test.";
}

function QuoteDemo() {
  const { state, reload } = useAsyncData(loadTip);

  return (
    <div>
      {state.status === "loading" && <p>Loading...</p>}
      {state.status === "error" && <p role="alert">{state.message}</p>}
      {state.status === "success" && <p>💡 {state.data}</p>}
      <button onClick={reload} disabled={state.status === "loading"}>
        {state.status === "error" ? "Try again" : "Reload"}
      </button>
    </div>
  );
}

export default QuoteDemo;
```

<LiveDemo name="l71-1/QuoteDemo" />

The fake server fails every second time, so you can see the error state. Press "Try again".

- `loadTip` is defined **outside** the component, so it is stable. If you create the function in a component, wrap it in `useCallback`. Otherwise the effect starts again in every render.
- `attempt` is only a number that changes. It makes the effect run again.
- `.then(success, failure)` is another way to handle both results of a promise.

This hook is good for learning. In real projects, TanStack Query does the same and much more (Module 8).

## Mini-project: a focus timer

You work for 25 minutes, then take a break of 5 minutes. The app counts down, changes between the two phases, remembers how many sessions you have finished, and shows the time in the browser tab.

<LiveDemo name="l71-2/FocusTimer" />

The button "Skip 60 s" exists only so that you can test it quickly.

### The plan

| Part | Tool |
| --- | --- |
| Time, phase and number of sessions, which change together | `useReducer` |
| Counting every second | `useEffect` with a cleanup |
| The title of the tab | `useEffect` |
| Remembering the sessions | `useLocalStorage`-like saving |
| Keeping the component small | A custom hook |

### The rules

```ts
// src/timerReducer.ts
export type Phase = "focus" | "break";

export type TimerState = {
  phase: Phase;
  secondsLeft: number;
  isRunning: boolean;
  finishedSessions: number;
};

export type TimerAction =
  | { type: "toggled" }
  | { type: "secondsPassed"; seconds: number }
  | { type: "reset" };

export const DURATIONS: Record<Phase, number> = {
  focus: 25 * 60,
  break: 5 * 60,
};

export const initialTimer: TimerState = {
  phase: "focus",
  secondsLeft: DURATIONS.focus,
  isRunning: false,
  finishedSessions: 0,
};

export function timerReducer(state: TimerState, action: TimerAction): TimerState {
  switch (action.type) {
    case "toggled":
      return { ...state, isRunning: !state.isRunning };
    case "secondsPassed": {
      const secondsLeft = state.secondsLeft - action.seconds;
      if (secondsLeft > 0) return { ...state, secondsLeft };

      const nextPhase: Phase = state.phase === "focus" ? "break" : "focus";
      return {
        ...state,
        phase: nextPhase,
        secondsLeft: DURATIONS[nextPhase],
        finishedSessions: state.finishedSessions + (state.phase === "focus" ? 1 : 0),
      };
    }
    case "reset":
      return { ...initialTimer, finishedSessions: state.finishedSessions };
  }
}
```

When a phase ends, **three** values change together. This is exactly what a reducer is good at.

### The hook

```ts
// src/useFocusTimer.ts
import { useEffect, useReducer } from "react";
import { initialTimer, timerReducer } from "./timerReducer";
import type { TimerState } from "./timerReducer";

const STORAGE_KEY = "focus-sessions";

function loadTimer(initial: TimerState): TimerState {
  const saved = Number(localStorage.getItem(STORAGE_KEY));
  const isValid = Number.isInteger(saved) && saved >= 0;
  return { ...initial, finishedSessions: isValid ? saved : 0 };
}

export function useFocusTimer() {
  const [timer, dispatch] = useReducer(timerReducer, initialTimer, loadTimer);
  const { isRunning, finishedSessions } = timer;

  useEffect(() => {
    if (!isRunning) return;

    const timerId = setInterval(() => {
      dispatch({ type: "secondsPassed", seconds: 1 });
    }, 1000);
    return () => clearInterval(timerId);
  }, [isRunning]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, String(finishedSessions));
  }, [finishedSessions]);

  return { timer, dispatch };
}
```

- The third argument of `useReducer` is a function that prepares the first state. It runs only once, like the lazy start value of `useState`.
- `Number(null)` is 0, so a missing value needs no special case.
- The first effect depends on `isRunning` only. The timer isn't created again every second, because `dispatch` always works with the newest state.

### The component

```tsx
// src/FocusTimer.tsx
import { useEffect } from "react";
import { useFocusTimer } from "./useFocusTimer";

function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(rest).padStart(2, "0")}`;
}

function FocusTimer() {
  const { timer, dispatch } = useFocusTimer();
  const { phase, secondsLeft, isRunning, finishedSessions } = timer;
  const time = formatTime(secondsLeft);

  useEffect(() => {
    if (!isRunning) return;

    const oldTitle = document.title;
    document.title = `${time} ${phase}`;
    return () => {
      document.title = oldTitle;
    };
  }, [isRunning, time, phase]);

  return (
    <section className="card">
      <h3>{phase === "focus" ? "🎯 Focus" : "☕ Break"}</h3>
      <p style={{ fontSize: "2.5rem", margin: 0 }}>{time}</p>
      <button onClick={() => dispatch({ type: "toggled" })}>
        {isRunning ? "Pause" : "Start"}
      </button>
      <button onClick={() => dispatch({ type: "secondsPassed", seconds: 60 })}>
        Skip 60 s
      </button>
      <button onClick={() => dispatch({ type: "reset" })}>Reset</button>
      <p>Finished sessions: {finishedSessions}</p>
    </section>
  );
}

export default FocusTimer;
```

The component only shows data and sends actions. If you change the design, you don't touch the rules. If you change the rules, you don't touch the design.

### Test the rules

```ts
// src/timerReducer.test.ts
import { expect, it } from "vitest";
import { DURATIONS, initialTimer, timerReducer } from "./timerReducer";

it("starts a break and counts the session when the focus time is over", () => {
  const almostDone = { ...initialTimer, secondsLeft: 1, isRunning: true };
  const next = timerReducer(almostDone, { type: "secondsPassed", seconds: 1 });

  expect(next.phase).toBe("break");
  expect(next.secondsLeft).toBe(DURATIONS.break);
  expect(next.finishedSessions).toBe(1);
  expect(next.isRunning).toBe(true);
});

it("keeps the finished sessions after a reset", () => {
  const next = timerReducer({ ...initialTimer, finishedSessions: 3 }, { type: "reset" });

  expect(next.finishedSessions).toBe(3);
  expect(next.phase).toBe("focus");
});
```

You don't have to wait 25 minutes to test the end of a session. This is the great advantage of pure functions.

### Improvements

1. **Easy:** let the user choose the duration.
2. **Medium:** play a short sound at the end of a phase.
3. **Difficult:** browsers slow down timers in hidden tabs. Store the end time with `Date.now()`, and calculate the remaining seconds from it.

## Which hook do I need?

| Question | Hook |
| --- | --- |
| Can I calculate it? | None |
| Does it change and is it visible? | `useState` |
| Do several values change together, by rules? | `useReducer` |
| Must I remember it invisibly, or reach an element? | `useRef` |
| Do many distant components need it? | `useContext` |
| Must I synchronize with something outside React? | `useEffect` |
| Is a calculation measurably slow? | `useMemo` |
| Must a function stay the same? | `useCallback` |
| Do I need an id for accessibility? | `useId` |
| Do I use the same logic again? | Your own hook |

## Chapter 4 review

**Key takeaways**

- A custom hook is a function with `use` in its name that calls other hooks.
- It shares logic, not state.
- Pure rules belong in a reducer, side effects in effects or event handlers, and the UI in the component.

**Knowledge assessment**

1. Two components call `useCounter()`. Do they share the count?
2. Why does the interval effect depend only on `isRunning`?
3. What are the advantages of `timerReducer` in its own file?

::: details Show the answers
1. No. Each call has its own state.
2. It only sends actions. The reducer receives the newest state, so the effect doesn't need the seconds.
3. You can test it without React, and all rules are in one place.
:::

## Module 5 is complete

You know all important hooks, when to use them, and when not to. Module 6 covers advanced React: composition patterns, error boundaries, Suspense and performance.
