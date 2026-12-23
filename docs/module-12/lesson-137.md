# Lesson 137: Testing custom hooks and context

Module 12, Chapter 2. The goal is to test a hook without inventing a component for it, and to test components that need a provider.

## Do you need a test for the hook?

A hook is used by a component. If the component is tested, the hook is tested too. So a test of its own is useful only if:

- several components use the hook, or
- the hook has rules with many cases, for example a timer.

## Calling a hook in a test

This hook counts the seconds of a reservation:

```ts
// src/useCountdown.ts
import { useEffect, useEffectEvent, useState } from "react";

export function useCountdown(seconds: number, onEnd: () => void): number {
  const [left, setLeft] = useState(seconds);
  const handleEnd = useEffectEvent(onEnd);

  useEffect(() => {
    const endsAt = Date.now() + seconds * 1000;
    const timer = setInterval(() => {
      const next = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setLeft(next);
      if (next === 0) {
        clearInterval(timer);
        handleEnd();
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [seconds]);

  return left;
}

export function formatTime(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
```

It remembers the **end time** and calculates the rest from it. If it only counted down by one each second, it would be wrong in a hidden tab, because browsers slow down timers there. `useEffectEvent` always calls the newest `onEnd` (Lesson 62).

You can't call `useCountdown(600, ...)` directly in a test. Hooks work only inside a component. **`renderHook`** creates a small, invisible component for you:

```tsx
// src/useCountdown.test.tsx
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { formatTime, useCountdown } from "./useCountdown";

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

function wait(seconds: number) {
  act(() => {
    vi.advanceTimersByTime(seconds * 1000);
  });
}

it("counts down", () => {
  const { result } = renderHook(() => useCountdown(600, vi.fn()));
  expect(result.current).toBe(600);

  wait(3);

  expect(result.current).toBe(597);
});

it("reports the end once", () => {
  const onEnd = vi.fn();
  const { result } = renderHook(() => useCountdown(5, onEnd));

  wait(4);
  expect(onEnd).not.toHaveBeenCalled();

  wait(20);
  expect(result.current).toBe(0);
  expect(onEnd).toHaveBeenCalledTimes(1);
});

it("stops when the component disappears", () => {
  const onEnd = vi.fn();
  const { unmount } = renderHook(() => useCountdown(5, onEnd));

  unmount();
  wait(10);

  expect(onEnd).not.toHaveBeenCalled();
  expect(vi.getTimerCount()).toBe(0);
});

it("starts again with a new time", () => {
  const { result, rerender } = renderHook(({ seconds }) => useCountdown(seconds, vi.fn()), {
    initialProps: { seconds: 5 },
  });
  wait(2);

  rerender({ seconds: 60 });
  wait(1);

  expect(result.current).toBe(59);
});

it.each([
  [600, "10:00"],
  [65, "1:05"],
  [0, "0:00"],
])("shows %i seconds as %s", (seconds, text) => {
  expect(formatTime(seconds)).toBe(text);
});
```

**Line by line:**

1. **`result.current`** is what the hook returned last. Always read it fresh. If you write `const left = result.current` at the beginning, `left` keeps the old number.
2. **`act`** says: "This causes changes in React. Do all updates before you continue." `render` and `user.click` use `act` automatically. You need it yourself only if **you** cause the change, as here with the clock, or when you call a function that the hook returned: `act(() => result.current.add())`.
3. **`unmount()`** removes the component. So you can test the cleanup of an effect. `vi.getTimerCount()` proves that no timer is left.
4. **`rerender`** renders again with other props.

If `act` is missing, you see this message in the terminal:

```text
An update to TestComponent inside a test was not wrapped in act(...).
```

It means: "Something changed after your test had stopped looking." Often the cause is not a missing `act`, but a missing `await screen.findBy...`.

## Context: the component needs a provider

A user can mark concerts as favorites:

```tsx
// src/FavoritesProvider.tsx
import { createContext, use, useState } from "react";
import type { ReactNode } from "react";

type Favorites = {
  ids: ReadonlySet<string>;
  toggle: (id: string) => void;
};

const FavoritesContext = createContext<Favorites | null>(null);

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const [ids, setIds] = useState<ReadonlySet<string>>(new Set());

  function toggle(id: string) {
    setIds((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  return <FavoritesContext value={{ ids, toggle }}>{children}</FavoritesContext>;
}

// oxlint-disable-next-line react/only-export-components
export function useFavorites(): Favorites {
  const favorites = use(FavoritesContext);
  if (!favorites) throw new Error("useFavorites needs a <FavoritesProvider>");
  return favorites;
}
```

```tsx
// src/FavoriteButton.tsx
import { useFavorites } from "./FavoritesProvider";

function FavoriteButton({ id, title }: { id: string; title: string }) {
  const { ids, toggle } = useFavorites();
  const isFavorite = ids.has(id);

  return (
    <button
      type="button"
      aria-pressed={isFavorite}
      aria-label={`Favorite: ${title}`}
      onClick={() => toggle(id)}
    >
      {isFavorite ? "★" : "☆"}
    </button>
  );
}

export default FavoriteButton;
```

`next.delete(id)` returns `true` if the id was there. If not, it is added.

The option **`wrapper`** puts something around the tested component:

```tsx
// src/FavoriteButton.test.tsx
import { render, renderHook, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import FavoriteButton from "./FavoriteButton";
import { FavoritesProvider, useFavorites } from "./FavoritesProvider";

it("can be switched on and off", async () => {
  const user = userEvent.setup();
  render(<FavoriteButton id="1" title="Night of Jazz" />, { wrapper: FavoritesProvider });
  const button = screen.getByRole("button", { name: "Favorite: Night of Jazz" });

  await user.click(button);
  expect(button).toHaveAttribute("aria-pressed", "true");

  await user.click(button);
  expect(button).toHaveAttribute("aria-pressed", "false");
});

it("shares the favorites between components", async () => {
  const user = userEvent.setup();
  render(
    <>
      <FavoriteButton id="1" title="First" />
      <FavoriteButton id="1" title="Second" />
      <FavoriteButton id="2" title="Other" />
    </>,
    { wrapper: FavoritesProvider },
  );

  await user.click(screen.getByRole("button", { name: "Favorite: First" }));

  expect(screen.getByRole("button", { name: "Favorite: Second", pressed: true })).toBeVisible();
  expect(screen.getByRole("button", { name: "Favorite: Other", pressed: false })).toBeVisible();
});

it("explains a missing provider", () => {
  vi.spyOn(console, "error").mockImplementation(() => {});

  expect(() => renderHook(() => useFavorites())).toThrow("needs a <FavoritesProvider>");
});
```

- We use the **real** provider, not a false one. So the test also checks that button and provider work together.
- `{ pressed: true }` searches only for a button that is switched on.
- In the last test, React would print the error in red. It is expected, so `spyOn` keeps the terminal quiet.

## Several providers

A real app has a router, a query client, favorites and more. Don't write them into each test. One helper is enough. You see it in the next lesson, together with the network.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `const { count } = result.current` at the start | Read `result.current.count` each time |
| `renderHook(() => useFilter([]))` in an endless loop | The array is new in each render. Create it outside |
| Testing the hook **and** the same rules again in each component | Rules in the hook test, one example in the component test |
| A mock for your own context | Use the real provider |

## Exercises

**Exercise 1.** Test this hook:

```ts
export function useToggle(start = false) {
  const [isOn, setIsOn] = useState(start);
  return { isOn, toggle: () => setIsOn((value) => !value) };
}
```

**Exercise 2.** Why does this test fail, although the hook is correct?

```ts
const { result } = renderHook(() => useToggle());
const { isOn, toggle } = result.current;
act(() => toggle());
expect(isOn).toBe(true);
```

**Exercise 3.** How do you test the countdown inside a component, without waiting?

## Solutions

**Exercise 1.**

```tsx
it("switches on and off", () => {
  const { result } = renderHook(() => useToggle());
  expect(result.current.isOn).toBe(false);

  act(() => result.current.toggle());
  expect(result.current.isOn).toBe(true);

  act(() => result.current.toggle());
  expect(result.current.isOn).toBe(false);
});
```

**Exercise 2.** `isOn` is a constant with the value of the first render. It must be `result.current.isOn`.

**Exercise 3.** The same way: `vi.useFakeTimers()`, `render`, and `act(() => vi.advanceTimersByTime(...))`. Then look at the text on the screen.
