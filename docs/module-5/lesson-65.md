# Lesson 65: useContext

Module 5, Chapter 2. The goal is to share data with many components without passing props through every level.

## What problem does it solve?

Some data is needed in many places: the theme, the language, the logged-in user. With props, every component in between must pass it on (prop drilling, Lesson 56).

**Context** makes a value available to a whole part of the tree:

```text
Props:                          Context:

App (theme)                     ThemeContext (theme)
 └── Page theme={theme}          └── Page
      └── Panel theme={theme}         └── Panel
           └── Button theme={theme}        └── Button  ← reads the theme directly
```

Think of a radio station. The station sends, and every radio in the area can receive. Nobody has to carry the message from house to house.

## Three steps

1. **Create** a context: `createContext(defaultValue)`.
2. **Provide** a value: `<ThemeContext value={...}>`.
3. **Read** it: `useContext(ThemeContext)`.

## Example 1: a theme

```tsx
// src/ThemeDemo.tsx
import { createContext, useContext, useState } from "react";

type Theme = "light" | "dark";

const ThemeContext = createContext<Theme>("light");

function ThemedButton() {
  const theme = useContext(ThemeContext);
  const style =
    theme === "dark"
      ? { background: "#222", color: "#fff" }
      : { background: "#fff", color: "#222" };

  return <button style={style}>I use the {theme} theme</button>;
}

function Panel() {
  return (
    <div className="card">
      <ThemedButton />
      <ThemedButton />
    </div>
  );
}

function ThemeDemo() {
  const [theme, setTheme] = useState<Theme>("light");

  return (
    <ThemeContext value={theme}>
      <button onClick={() => setTheme(theme === "light" ? "dark" : "light")}>
        Change theme
      </button>
      <Panel />
    </ThemeContext>
  );
}

export default ThemeDemo;
```

<LiveDemo name="l65-1/ThemeDemo" />

`Panel` knows nothing about the theme. `ThemedButton` reads it directly.

`useContext` looks **upwards** in the tree and takes the value of the **nearest** provider. Without a provider, it uses the default value from `createContext`.

::: tip Old and new syntax
Before React 19, you had to write `<ThemeContext.Provider value={theme}>`. Both work, and you will see the longer form in many projects.
:::

## Example 2: a safe context with functions

Usually, components also want to **change** the value. And often there is no useful default. This is the pattern that professional projects use:

```tsx
// src/auth.tsx
import { createContext, useContext, useState } from "react";
import type { ReactNode } from "react";

type User = { name: string };

type AuthContextValue = {
  user: User | null;
  logIn: (name: string) => void;
  logOut: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);

  const value: AuthContextValue = {
    user,
    logIn: (name) => setUser({ name }),
    logOut: () => setUser(null),
  };

  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (value === null) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return value;
}
```

```tsx
// src/AuthDemo.tsx
import { AuthProvider, useAuth } from "./auth";

function UserMenu() {
  const { user, logIn, logOut } = useAuth();

  if (user === null) {
    return <button onClick={() => logIn("Anna")}>Log in as Anna</button>;
  }

  return (
    <p>
      Hello, {user.name}! <button onClick={logOut}>Log out</button>
    </p>
  );
}

function OrdersPage() {
  const { user } = useAuth();
  return <p>{user ? `Orders of ${user.name}: none yet` : "Log in to see your orders."}</p>;
}

function AuthDemo() {
  return (
    <AuthProvider>
      <UserMenu />
      <OrdersPage />
    </AuthProvider>
  );
}

export default AuthDemo;
```

<LiveDemo name="l65-2/AuthDemo" />

**What is good about this pattern:**

1. The context itself is **not exported**. Others can use only `AuthProvider` and `useAuth`.
2. `AuthProvider` receives `children`, so it can be placed around any part of the app.
3. `useAuth` removes `null` from the type. Components don't have to check whether the provider exists.
4. If somebody forgets the provider, there is a clear error message instead of a strange bug.

::: tip A linter warning you may see
`npm run lint` may say: "Fast refresh only works when a file only exports components". The file exports a component **and** a hook. It is only a hint about development comfort: after a change in this file, Vite reloads the page instead of updating it. Many teams accept this for context files. To avoid it, move the context and `useAuth` into a second file.
:::

## Example 3: different values in different places

```tsx
// src/LevelDemo.tsx
import { createContext, useContext } from "react";
import type { ReactNode } from "react";

const LevelContext = createContext(0);

function Section({ children }: { children: ReactNode }) {
  const level = useContext(LevelContext);
  return (
    <LevelContext value={level + 1}>
      <section className="card">{children}</section>
    </LevelContext>
  );
}

function Title({ children }: { children: ReactNode }) {
  const level = useContext(LevelContext);
  return <strong style={{ fontSize: `${1.6 - level * 0.2}rem` }}>{children}</strong>;
}

function LevelDemo() {
  return (
    <Section>
      <Title>Book</Title>
      <Section>
        <Title>Chapter</Title>
        <Section>
          <Title>Lesson</Title>
        </Section>
      </Section>
    </Section>
  );
}

export default LevelDemo;
```

<LiveDemo name="l65-3/LevelDemo" />

Each `Section` reads the level above it and provides the next one. The titles become smaller by themselves. So a provider doesn't have to be at the top of the app.

## `use`: the newer way to read

React 19 has a function `use(ThemeContext)`, which does the same as `useContext`. The difference is that you may call it after a condition or an early `return`. `useContext` remains correct, and this course uses it.

## How does it work inside?

When the value of a provider changes (compared with `Object.is`), React renders **every** component that reads this context, wherever it is.

This has a consequence. In `AuthProvider`, `value` is a new object in each render of the provider. If the provider renders for another reason, all readers render too. For most apps this doesn't matter. If it does, `useMemo` helps (Lesson 67), or you split one large context into several small ones.

## Context is not a complete state manager

Context only **transports** a value. The state itself lives in `useState` or `useReducer`.

| Good for context | Better somewhere else |
| --- | --- |
| Theme, language, logged-in user | The text in an input: local state |
| Data that changes rarely | Data that changes many times per second: a state library |
| Data that many components need | Data from a server: TanStack Query |

**Before you use context, try this:**

1. Pass props. Two or three levels are fine.
2. Send finished components as `children` (Lesson 47).
3. Then use context.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| Reading the context in the same component that provides it | `useContext` looks only above. Move the reader into a child. |
| One huge context for everything | Every change renders all readers. Split it by topic. |
| `createContext({} as AuthContextValue)` | This is a lie to TypeScript. Use `null` and a hook with a check. |

## Exercises

**Exercise 1.** What does `ThemedButton` show without a provider above it?

**Exercise 2 (coding).** Write a context for the language (`"en"` or `"fr"`) with a hook `useLanguage`, and a component that shows a greeting.

## Solutions

**Exercise 1.** "I use the light theme". That is the default value of `createContext`.

**Exercise 2**

```tsx
// src/LanguageDemo.tsx
import { createContext, useContext, useState } from "react";
import type { ReactNode } from "react";

const texts = {
  en: { greeting: "Good morning", change: "Passer au français" },
  fr: { greeting: "Bonjour", change: "Switch to English" },
};

type Language = keyof typeof texts;

type LanguageContextValue = {
  t: (typeof texts)[Language];
  toggleLanguage: () => void;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>("en");

  return (
    <LanguageContext
      value={{
        t: texts[language],
        toggleLanguage: () => setLanguage(language === "en" ? "fr" : "en"),
      }}
    >
      {children}
    </LanguageContext>
  );
}

function useLanguage(): LanguageContextValue {
  const value = useContext(LanguageContext);
  if (value === null) throw new Error("useLanguage needs LanguageProvider");
  return value;
}

function Greeting() {
  const { t, toggleLanguage } = useLanguage();
  return (
    <p>
      {t.greeting}! <button onClick={toggleLanguage}>{t.change}</button>
    </p>
  );
}

function LanguageDemo() {
  return (
    <LanguageProvider>
      <Greeting />
    </LanguageProvider>
  );
}

export default LanguageDemo;
```

<LiveDemo name="l65-4/LanguageDemo" />

`keyof typeof texts` creates the type from the data. For a third language, you add only one object.
