# Lesson 118: Tailwind in components, and dark mode

Module 10, Chapter 2. The goal is to build reusable components with Tailwind, and an app with a light and a dark mode.

## Variants

A button exists in several versions. Put the classes of each version into an object:

```tsx
// src/Button.tsx
import type { ComponentProps } from "react";
import { cn } from "./cn";

const variants = {
  primary: "bg-brand text-on-brand hover:bg-brand-strong",
  secondary: "border border-line bg-surface text-ink hover:bg-muted",
  ghost: "text-ink hover:bg-muted",
};

const sizes = {
  small: "h-9 px-3 text-sm",
  normal: "h-11 px-4",
};

type Props = ComponentProps<"button"> & {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
};

function Button({
  variant = "primary",
  size = "normal",
  type = "button",
  className,
  ...rest
}: Props) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg font-semibold transition-colors",
        "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand",
        "disabled:cursor-not-allowed disabled:opacity-60",
        variants[variant],
        sizes[size],
        className,
      )}
      {...rest}
    />
  );
}

export default Button;
```

`keyof typeof variants` is `"primary" | "secondary" | "ghost"`. When you add a version to the object, the type grows automatically (Lesson 41).

## `cn`: join classes without conflicts

```ts
// src/cn.ts
import { clsx } from "clsx";
import type { ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...classes: ClassValue[]) {
  return twMerge(clsx(classes));
}
```

```powershell
npm install clsx tailwind-merge
```

**Why two libraries?** Imagine `<Button className="px-8">`. Then the element has `px-4 px-8`. Which one wins? Not the last one in the text, but the one that comes later in the **CSS file**, and you can't influence that.

`twMerge` knows the classes of Tailwind and removes the earlier one of a conflict: `cn("px-4", "px-8")` gives `"px-8"`. `clsx` handles the conditions (Lesson 113).

You will find this function `cn` in very many projects.

## Colors with a meaning

In `Button` there is no `bg-teal-700`, but `bg-brand`. The name says what the color is **for**, not how it looks. This is the key to dark mode:

```css
/* src/index.css */
@import "tailwindcss";

@custom-variant dark (&:where(.dark, .dark *));

:root {
  --surface: #ffffff;
  --muted: #f1f5f4;
  --ink: #1c1917;
  --ink-soft: #57534e;
  --line: #d6d3d1;
  --brand: #0f766e;
  --brand-strong: #115e59;
  --on-brand: #ffffff;
  color-scheme: light;
}

.dark {
  --surface: #1c1917;
  --muted: #292524;
  --ink: #f5f5f4;
  --ink-soft: #a8a29e;
  --line: #44403c;
  --brand: #5eead4;
  --brand-strong: #99f6e4;
  --on-brand: #042f2e;
  color-scheme: dark;
}

@theme inline {
  --color-surface: var(--surface);
  --color-muted: var(--muted);
  --color-ink: var(--ink);
  --color-ink-soft: var(--ink-soft);
  --color-line: var(--line);
  --color-brand: var(--brand);
  --color-brand-strong: var(--brand-strong);
  --color-on-brand: var(--on-brand);
}

body {
  background: var(--surface);
  color: var(--ink);
}
```

**Line by line:**

1. `:root` contains the light colors, and `.dark` the dark ones. The **names are the same**.
2. `@theme inline` tells Tailwind to create classes from them: `bg-surface`, `text-ink`, `border-line`. `inline` means: use the variable directly, so that a change on the page works immediately.
3. `@custom-variant dark` makes the prefix `dark:` react to the class `dark`. Without this line, it follows the setting of the operating system.
4. `color-scheme` tells the **browser** too. Then scroll bars, checkboxes and date fields also become dark.

When the `<html>` element gets the class `dark`, all variables change, and with them the whole page. No component has to know about it. You need `dark:` only for exceptions, for example a picture: `dark:opacity-80`.

**Dark mode isn't an inverted light mode.** The brand color is dark in the light version, and light in the dark version, because it must be readable in both.

## The switch

There should be three choices, because many people want "as in my system":

```ts
// src/useTheme.ts
import { useEffect, useState } from "react";

export const themes = ["system", "light", "dark"] as const;
export type Theme = (typeof themes)[number];

const KEY = "course:theme";

function loadTheme(): Theme {
  try {
    const saved = localStorage.getItem(KEY);
    return themes.find((theme) => theme === saved) ?? "system";
  } catch {
    return "system";
  }
}

export function useTheme() {
  const [theme, setTheme] = useState(loadTheme);

  useEffect(() => {
    const systemIsDark = window.matchMedia("(prefers-color-scheme: dark)");

    function apply() {
      const isDark = theme === "dark" || (theme === "system" && systemIsDark.matches);
      document.documentElement.classList.toggle("dark", isDark);
    }

    apply();
    systemIsDark.addEventListener("change", apply);
    return () => systemIsDark.removeEventListener("change", apply);
  }, [theme]);

  function changeTheme(next: Theme) {
    setTheme(next);
    try {
      localStorage.setItem(KEY, next);
    } catch {
      // Not saved, but it works until the page is closed
    }
  }

  return [theme, changeTheme] as const;
}
```

`matchMedia` asks a media query from JavaScript. The event `change` arrives when the user changes the system setting while the page is open. The `<html>` element is outside of React, so an effect is correct here.

```tsx
// src/ThemeDemo.tsx
import Button from "./Button";
import { themes, useTheme } from "./useTheme";
import "./index.css";

function ThemeDemo() {
  const [theme, setTheme] = useTheme();

  return (
    <>
      <fieldset className="flex flex-wrap items-center gap-4">
        <legend className="mb-1 font-semibold">Theme</legend>
        {themes.map((item) => (
          <label key={item} className="flex items-center gap-1 capitalize">
            <input
              type="radio"
              name="theme"
              className="accent-brand"
              checked={theme === item}
              onChange={() => setTheme(item)}
            />
            {item}
          </label>
        ))}
      </fieldset>

      <article className="mt-6 max-w-md rounded-2xl border border-line bg-surface p-6 shadow-sm">
        <h2 className="text-xl font-bold">Your trip to Yerevan</h2>
        <p className="mt-2 text-ink-soft">Three days in May, with a hotel near the center.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button>Book now</Button>
          <Button variant="secondary">Details</Button>
          <Button variant="ghost" size="small" className="px-6">
            Share
          </Button>
        </div>
      </article>
    </>
  );
}

export default ThemeDemo;
```

<DemoFrame name="l118-1/ThemeDemo" />

### The white flash

React starts only after the JavaScript was loaded. For a moment, the page would be white, also in dark mode. In a real app, put a small script into the `<head>` of `index.html`. It runs before anything is painted:

```html
<script>
  try {
    const saved = localStorage.getItem("course:theme");
    const systemIsDark = matchMedia("(prefers-color-scheme: dark)").matches;
    if (saved === "dark" || (saved !== "light" && systemIsDark)) {
      document.documentElement.classList.add("dark");
    }
  } catch {}
</script>
```

## Finished components: shadcn/ui

You don't have to build dialogs, menus and date fields yourself. **shadcn/ui** is a very popular collection for React and Tailwind. It isn't a normal library: a command **copies the source code** of a component into your project, and then it belongs to you.

It uses the same ideas as this lesson: `cn`, variants, and colors with a meaning. So you can already read its code.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `className` from outside has no effect | `twMerge` |
| `dark:` on each single element | Variables with a meaning |
| Pure black `#000` with pure white text | Softer tones. Strong contrast glows in the dark |
| Shadows in dark mode | They are almost invisible. Use a lighter surface or a border |
| Only light and dark, without "system" | Respect the setting of the user |

## Exercises

**Exercise 1.** Add the variant `danger` with a red background to the button.

**Exercise 2.** What is the result of `cn("p-4 text-sm", false && "hidden", "p-6")`?

**Exercise 3.** Write a component `Alert` with the kinds `info`, `success` and `error`.

## Solutions

**Exercise 1.** `danger: "bg-red-700 text-white hover:bg-red-800",` in `variants`. The type is updated automatically.

**Exercise 2.** `"text-sm p-6"`. `false` disappears, and `p-4` is removed because `p-6` comes later.

**Exercise 3.**

```tsx
const kinds = {
  info: "border-blue-300 bg-blue-50 text-blue-900",
  success: "border-green-300 bg-green-50 text-green-900",
  error: "border-red-300 bg-red-50 text-red-900",
};

type Props = { kind: keyof typeof kinds; children: ReactNode };

function Alert({ kind, children }: Props) {
  return (
    <div
      role={kind === "error" ? "alert" : "status"}
      className={cn("rounded-lg border p-4", kinds[kind])}
    >
      {children}
    </div>
  );
}
```
