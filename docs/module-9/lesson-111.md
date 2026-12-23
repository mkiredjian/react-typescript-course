# Lesson 111: Zustand in practice

Module 9, Chapter 3. The goal is to save a store in the browser, to read several values, and to test a store.

## Save the state: `persist`

A **middleware** adds an ability to a store. `persist` saves it in `localStorage` and loads it at the start:

```ts
// src/settingsStore.ts
import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Theme = "light" | "dark";

type Settings = { theme: Theme; fontSize: number };

type SettingsStore = Settings & {
  isPanelOpen: boolean;
  setTheme: (theme: Theme) => void;
  changeFontSize: (step: number) => void;
  togglePanel: () => void;
  reset: () => void;
};

const defaults: Settings = { theme: "light", fontSize: 16 };

function readSettings(saved: unknown): Settings {
  const values: Partial<Record<keyof Settings, unknown>> =
    typeof saved === "object" && saved !== null ? saved : {};
  const { theme, fontSize } = values;

  return {
    theme: theme === "dark" || theme === "light" ? theme : defaults.theme,
    fontSize:
      typeof fontSize === "number" && fontSize >= 12 && fontSize <= 28
        ? fontSize
        : defaults.fontSize,
  };
}

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set) => ({
      ...defaults,
      isPanelOpen: true,
      setTheme: (theme) => set({ theme }),
      changeFontSize: (step) =>
        set((state) => ({ fontSize: Math.min(28, Math.max(12, state.fontSize + step)) })),
      togglePanel: () => set((state) => ({ isPanelOpen: !state.isPanelOpen })),
      reset: () => set(defaults),
    }),
    {
      name: "course:settings",
      partialize: ({ theme, fontSize }) => ({ theme, fontSize }),
      merge: (saved, current) => ({ ...current, ...readSettings(saved) }),
    },
  ),
);
```

| Option | Meaning |
| --- | --- |
| `name` | The key in `localStorage`. It must be unique |
| `partialize` | Which part is saved. Here: not the open panel |
| `merge` | How saved and new state are combined. A good place to **check** the saved data |
| `version`, `migrate` | For changes of the format |

Functions can't be saved as JSON, so they are left out automatically.

Data from `localStorage` comes from outside. A user can change it, and an old version of your app may have written something else. Without `merge`, `persist` trusts it completely.

```tsx
// src/SettingsDemo.tsx
import { useShallow } from "zustand/react/shallow";
import { useSettingsStore } from "./settingsStore";

function Panel() {
  const { theme, fontSize, setTheme, changeFontSize, reset } = useSettingsStore(
    useShallow((state) => ({
      theme: state.theme,
      fontSize: state.fontSize,
      setTheme: state.setTheme,
      changeFontSize: state.changeFontSize,
      reset: state.reset,
    })),
  );

  return (
    <div className="card">
      <button
        aria-pressed={theme === "dark"}
        onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
      >
        Dark mode
      </button>
      <button onClick={() => changeFontSize(-2)}>A−</button>
      <button onClick={() => changeFontSize(2)}>A+</button> {fontSize} px{" "}
      <button onClick={reset}>Reset</button>
    </div>
  );
}

function Preview() {
  const isDark = useSettingsStore((state) => state.theme === "dark");
  const fontSize = useSettingsStore((state) => state.fontSize);

  return (
    <p
      style={{
        padding: 16,
        fontSize,
        background: isDark ? "#1b1b1f" : "#ffffff",
        color: isDark ? "#f5f5f5" : "#1b1b1f",
      }}
    >
      This text uses your settings.
    </p>
  );
}

function SettingsDemo() {
  const isPanelOpen = useSettingsStore((state) => state.isPanelOpen);
  const togglePanel = useSettingsStore((state) => state.togglePanel);

  return (
    <>
      <button onClick={togglePanel}>{isPanelOpen ? "Hide" : "Show"} settings</button>
      {isPanelOpen && <Panel />}
      <Preview />
    </>
  );
}

export default SettingsDemo;
```

<LiveDemo name="l111-1/SettingsDemo" />

Change the settings, close the panel, and **reload the page**. The settings are still there, but the panel is open again, because it isn't saved.

### When the format changes

You rename `fontSize` to `textSize` in the next version of your app. The users still have the old data:

```ts
{
  name: "course:settings",
  version: 1,
  migrate: (saved, oldVersion) => {
    if (oldVersion === 0) {
      const { fontSize, ...rest } = saved as { fontSize: number; theme: Theme };
      return { ...rest, textSize: fontSize };
    }
    return saved as Settings;
  },
}
```

It is the same idea as database migrations with Flyway. Without `version`, the number is 0.

### What must not be saved?

Tokens, passwords and personal data (Lesson 100). `localStorage` can be read by every script on the page.

## Several values: `useShallow`

`Panel` needs five values. This is the trap from Lesson 106:

```tsx
const { theme, fontSize } = useSettingsStore((state) => ({ // ❌ endless renders
  theme: state.theme,
  fontSize: state.fontSize,
}));
```

The selector creates a new object each time. In Zustand 5, the app crashes with `Maximum update depth exceeded`.

`useShallow` compares the **content** of the object, one level deep. If all values are the same, it returns the old object:

```tsx
const { theme, fontSize } = useSettingsStore(
  useShallow((state) => ({ theme: state.theme, fontSize: state.fontSize })), // ✅
);
```

It also helps with selectors that create arrays, for example `useShallow((state) => state.items.map((item) => item.id))`.

For one or two values, several simple selectors are easier to read, like in `Preview`.

## Immer, if you want it

For deep objects, you can use the writing style of Redux Toolkit:

```powershell
npm install immer
```

```ts
import { immer } from "zustand/middleware/immer";

export const useProfileStore = create<ProfileStore>()(
  immer((set) => ({
    user: { name: "Anna", address: { city: "Yerevan" } },
    setCity: (city) =>
      set((state) => {
        state.user.address.city = city;
      }),
  })),
);
```

## DevTools

Zustand works with the same browser extension as Redux:

```ts
import { devtools } from "zustand/middleware";

export const useCartStore = create<CartStore>()(
  devtools(
    (set) => ({
      items: [],
      clear: () => set({ items: [] }, undefined, "cart/clear"),
    }),
    { name: "cart" },
  ),
);
```

The third argument of `set` is the name in the list of the DevTools. If you combine several middlewares, put `devtools` on the outside: `devtools(persist(...))`.

## A large store in several files

If one store becomes too large and can't be divided, split the **code**:

```ts
// src/editorStore.ts
import { create } from "zustand";
import type { StateCreator } from "zustand";

type TextSlice = { text: string; setText: (text: string) => void };
type ZoomSlice = { zoom: number; zoomIn: () => void; resetView: () => void };
type EditorStore = TextSlice & ZoomSlice;

const createTextSlice: StateCreator<EditorStore, [], [], TextSlice> = (set) => ({
  text: "",
  setText: (text) => set({ text }),
});

const createZoomSlice: StateCreator<EditorStore, [], [], ZoomSlice> = (set) => ({
  zoom: 100,
  zoomIn: () => set((state) => ({ zoom: state.zoom + 10 })),
  resetView: () => set({ zoom: 100 }),
});

export const useEditorStore = create<EditorStore>()((...args) => ({
  ...createTextSlice(...args),
  ...createZoomSlice(...args),
}));
```

`StateCreator<EditorStore, [], [], TextSlice>` means: this function creates the part `TextSlice`, and `set` knows the complete store. The two empty lists are for middlewares.

Before you do this, ask whether two independent stores would be simpler. Usually they are.

## Testing

A store lives as long as the page. In tests, this means that one test sees the data of the previous one. So reset it before each test:

```ts
// src/settingsStore.test.ts
// @vitest-environment jsdom
import { beforeEach, expect, it } from "vitest";
import { useSettingsStore } from "./settingsStore";

beforeEach(() => {
  localStorage.clear();
  useSettingsStore.setState(useSettingsStore.getInitialState(), true);
});

it("doesn't make the text too large", () => {
  for (let i = 0; i < 20; i++) useSettingsStore.getState().changeFontSize(2);

  expect(useSettingsStore.getState().fontSize).toBe(28);
});

it("saves only the settings", () => {
  useSettingsStore.getState().setTheme("dark");

  const saved = JSON.parse(localStorage.getItem("course:settings") ?? "{}");
  expect(saved.state).toEqual({ theme: "dark", fontSize: 16 });
});

it("ignores broken data", async () => {
  localStorage.setItem(
    "course:settings",
    JSON.stringify({ state: { theme: "pink", fontSize: "huge" }, version: 0 }),
  );
  await useSettingsStore.persist.rehydrate();

  expect(useSettingsStore.getState()).toMatchObject({ theme: "light", fontSize: 16 });
});
```

- No component and no rendering is needed. You call the functions and look at the state.
- `getInitialState()` returns the state from the beginning. The `true` in `setState(..., true)` means "replace everything", not "merge".
- `persist.rehydrate()` loads the data again, like a new start of the app.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| A new object in the selector | `useShallow`, or several selectors |
| Everything is saved, also open menus | `partialize` |
| Trusting the saved data | Check it in `merge` |
| The same `name` in two stores | They overwrite each other |
| Tests influence each other | Reset the store |

## Exercises

**Exercise 1.** The cart from Lesson 110 should survive a reload. What do you change?

**Exercise 2.** Which of these lines cause endless renders?

```tsx
useCartStore((state) => state.items);
useCartStore((state) => state.items.length);
useCartStore((state) => state.items.filter((item) => item.price > 100));
useCartStore((state) => [state.items, state.clear]);
```

**Exercise 3.** You change the type of `items` in the cart. What can happen to users who already have data in the browser, and what do you do?

## Solutions

**Exercise 1.**

```ts
export const useCartStore = create<CartStore>()(
  persist(
    (set) => ({
      // ... the same as before
    }),
    { name: "shop:cart", partialize: ({ items }) => ({ items }) },
  ),
);
```

**Exercise 2.** The third and the fourth, because they create a new array with each call. The first returns an existing array, and the second a number.

**Exercise 3.** The app loads the old format, and may crash when it reads a missing field. Increase `version` and write `migrate`, or check the data in `merge` and start with an empty cart if it doesn't fit.
