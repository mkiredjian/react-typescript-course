# Lesson 82: Architecture of hooks, and a notification system

Module 6, Chapter 4. The goal is to combine the patterns of this module in a system that you can use in real projects. This lesson completes Module 6.

## Layers of hooks

In a growing app, hooks form layers:

```text
Component            useCheckout()
                         │
Feature hooks        useCart()   useAuth()
                         │
General hooks        useLocalStorage()   useDebouncedValue()
                         │
React                useState   useEffect   useContext
```

**Rules for the layers:**

1. A hook uses only hooks from its own layer or from below. `useLocalStorage` must not know anything about a cart.
2. Feature hooks speak the language of the business: `addItem`, `logIn`. General hooks speak about technology.
3. Components use mostly feature hooks.
4. Logic without hooks goes into normal functions. They are the easiest to test.

## Context and reducer: a short decision guide

| Question | Answer |
| --- | --- |
| Only one component needs it? | `useState` |
| Many values change together? | Reducer |
| Distant components need it? | Context |
| Both? | Reducer and context (Lesson 66) |
| Changes many times per second, in a large app? | A state library (Module 9) |
| Does it come from a server? | TanStack Query (Module 8) |

### Three useful patterns for reducers

**1. Events, not setters.** `{ type: "orderPaid" }` instead of `{ type: "setStatus" }` (Lesson 64).

**2. A reducer as a state machine.** Allow only steps that make sense:

```ts
case "submitted":
  if (state.status !== "editing") return state;
  return { ...state, status: "sending" };
```

A second click while sending changes nothing. The rule is in the reducer, not in five components.

**3. Small reducers together.** A large reducer can call smaller ones for each part:

```ts
function shopReducer(state: ShopState, action: ShopAction): ShopState {
  return {
    cart: cartReducer(state.cart, action),
    filter: filterReducer(state.filter, action),
  };
}
```

## Project: a notification system

Almost every app needs short messages, such as "Saved" or "No connection". Any component should be able to send one, and they should appear in a corner of the page and disappear by themselves.

<LiveDemo name="l82-1/App" />

### Which patterns do we need?

| Requirement | Tool |
| --- | --- |
| Several messages, adding and removing | Reducer |
| Any component can send one | Context and a hook |
| They appear above everything | Portal |
| They disappear after some seconds | Effect with a cleanup |
| A broken area must not destroy the page | Error boundary |

### Step 1: the rules

```ts
// src/noticeReducer.ts
export type NoticeKind = "success" | "error";

export type Notice = {
  id: string;
  kind: NoticeKind;
  text: string;
};

export type NoticeAction =
  | { type: "shown"; notice: Notice }
  | { type: "dismissed"; id: string };

const MAX_NOTICES = 3;

export function noticeReducer(notices: Notice[], action: NoticeAction): Notice[] {
  switch (action.type) {
    case "shown":
      return [...notices, action.notice].slice(-MAX_NOTICES);
    case "dismissed":
      return notices.filter((notice) => notice.id !== action.id);
  }
}
```

`slice(-3)` keeps only the last three messages. The id is created **outside** the reducer, because `crypto.randomUUID()` would make it impure.

### Step 2: context and hook

```ts
// src/useNotify.ts
import { createContext, useContext } from "react";
import type { NoticeKind } from "./noticeReducer";

export type Notify = (kind: NoticeKind, text: string) => void;

export const NotifyContext = createContext<Notify | null>(null);

export function useNotify(): Notify {
  const notify = useContext(NotifyContext);
  if (notify === null) {
    throw new Error("useNotify must be used inside NoticeProvider");
  }
  return notify;
}
```

This time, the context and the hook are in their own file without a component. That avoids the linter warning from Lesson 65.

### Step 3: one message

```tsx
// src/NoticeItem.tsx
import { useEffect } from "react";
import type { Notice } from "./noticeReducer";

type NoticeItemProps = {
  notice: Notice;
  onDismiss: (id: string) => void;
};

function NoticeItem({ notice, onDismiss }: NoticeItemProps) {
  const { id, kind, text } = notice;

  useEffect(() => {
    if (kind === "error") return;

    const timerId = setTimeout(() => onDismiss(id), 4000);
    return () => clearTimeout(timerId);
  }, [id, kind, onDismiss]);

  return (
    <div
      style={{
        display: "flex",
        gap: 12,
        alignItems: "center",
        padding: "10px 14px",
        borderRadius: 8,
        color: "white",
        background: kind === "error" ? "#b42318" : "#17653a",
      }}
    >
      <span>{text}</span>
      <button
        type="button"
        onClick={() => onDismiss(id)}
        aria-label={`Close: ${text}`}
        style={{ color: "white", background: "none", border: 0, cursor: "pointer" }}
      >
        ✕
      </button>
    </div>
  );
}

export default NoticeItem;
```

Errors stay until the user closes them. A message that contains important information shouldn't disappear while somebody is still reading it.

### Step 4: the provider

```tsx
// src/NoticeProvider.tsx
import { useCallback, useReducer } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import NoticeItem from "./NoticeItem";
import { noticeReducer } from "./noticeReducer";
import type { NoticeKind } from "./noticeReducer";
import { NotifyContext } from "./useNotify";

function NoticeProvider({ children }: { children: ReactNode }) {
  const [notices, dispatch] = useReducer(noticeReducer, []);

  const notify = useCallback((kind: NoticeKind, text: string) => {
    dispatch({ type: "shown", notice: { id: crypto.randomUUID(), kind, text } });
  }, []);

  const dismiss = useCallback((id: string) => {
    dispatch({ type: "dismissed", id });
  }, []);

  return (
    <NotifyContext value={notify}>
      {children}
      {createPortal(
        <div
          role="status"
          style={{
            position: "fixed",
            right: 16,
            bottom: 16,
            zIndex: 1000,
            display: "grid",
            gap: 8,
          }}
        >
          {notices.map((notice) => (
            <NoticeItem key={notice.id} notice={notice} onDismiss={dismiss} />
          ))}
        </div>,
        document.body,
      )}
    </NotifyContext>
  );
}

export default NoticeProvider;
```

**What to notice:**

- The context contains only `notify`, and `useCallback` keeps it stable. So components that send messages **don't** render when a message appears.
- `dismiss` must be stable, because it is a dependency of the effect in `NoticeItem`. Otherwise each new message would restart all timers.
- `role="status"` makes screen readers announce new messages. The element must exist **before** the first message arrives, so it is always there.

### Step 5: use it

```tsx
// src/App.tsx
import { useState } from "react";
import { ErrorBoundary } from "react-error-boundary";
import NoticeProvider from "./NoticeProvider";
import { useNotify } from "./useNotify";

function SaveForm() {
  const notify = useNotify();
  const [name, setName] = useState("");

  function handleSave() {
    if (name.trim() === "") {
      notify("error", "Please enter a name first");
      return;
    }
    notify("success", `${name} was saved`);
    setName("");
  }

  return (
    <p>
      <label>
        Name <input value={name} onChange={(event) => setName(event.target.value)} />
      </label>
      <button onClick={handleSave}>Save</button>
    </p>
  );
}

function RiskyWidget() {
  const [isBroken, setIsBroken] = useState(false);
  if (isBroken) throw new Error("The widget is broken");
  return <button onClick={() => setIsBroken(true)}>Break this widget</button>;
}

function App() {
  return (
    <NoticeProvider>
      <h3>My shop</h3>
      <SaveForm />
      <ErrorBoundary
        fallbackRender={({ resetErrorBoundary }) => (
          <p role="alert">
            This part doesn't work.{" "}
            <button onClick={resetErrorBoundary}>Try again</button>
          </p>
        )}
      >
        <RiskyWidget />
      </ErrorBoundary>
    </NoticeProvider>
  );
}

export default App;
```

`SaveForm` needs one line, `const notify = useNotify()`. It knows nothing about portals, timers or reducers. If you replace the whole system with a library next year, you change only the provider and the hook.

### Test the rules

```ts
// src/noticeReducer.test.ts
import { expect, it } from "vitest";
import { noticeReducer } from "./noticeReducer";
import type { Notice } from "./noticeReducer";

const create = (id: string): Notice => ({ id, kind: "success", text: `Notice ${id}` });

it("keeps only the last three notices", () => {
  const before = ["1", "2", "3"].map(create);
  const after = noticeReducer(before, { type: "shown", notice: create("4") });

  expect(after.map((notice) => notice.id)).toEqual(["2", "3", "4"]);
});

it("removes the dismissed notice", () => {
  const before = ["1", "2"].map(create);
  const after = noticeReducer(before, { type: "dismissed", id: "1" });

  expect(after.map((notice) => notice.id)).toEqual(["2"]);
});
```

### Improvements

1. **Easy:** add the kind `"info"`. TypeScript shows you what to change.
2. **Medium:** stop the timer while the mouse is over a message.
3. **Medium:** add an "Undo" button to a message. Hint: `Notice` gets an optional `action`.
4. **Difficult:** if the same text arrives twice, show it once with "(2)".

## Chapter 4 review

**Key takeaways**

- Use unions to describe props that depend on each other.
- Generic components keep full type checking for any data.
- General hooks know technology, and feature hooks know the business.
- Hide a complex system behind one simple hook.

**Knowledge assessment**

1. What does `onClick?: never` mean?
2. Why is the id created outside the reducer?
3. Why don't senders of messages render when a message appears?

::: details Show the answers
1. The property must not be sent.
2. A reducer must be pure, and a random id is different each time.
3. They read only `notify`, which never changes.
:::

## Module 6 is complete

You can now design components that others like to use, protect your app from errors, and make it fast where it matters. Module 7 brings several pages into your app with React Router.
