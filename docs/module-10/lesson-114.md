# Lesson 114: CSS Modules and Sass

Module 10, Chapter 1. The goal is to write CSS that belongs to only one component.

## What problem do they solve?

```css
/* Header.css */
.title { font-size: 32px; }

/* ProductCard.css */
.title { font-size: 16px; }
```

Both files are global, so the title of the header suddenly becomes small. Which one wins depends on the order of the imports. In a large app, nobody dares to delete a class any more, because it may be used somewhere.

## The solution: `.module.css`

If the file name ends with `.module.css`, Vite changes each class name into a unique one.

<video controls preload="none" poster="/videos/lesson-114-demo-1.jpg" src="/videos/lesson-114-demo-1.mp4"></video>

Here is a real example:

```css
/* src/Button.module.css */
.button {
  padding: 8px 16px;
  border: 1px solid transparent;
  border-radius: 8px;
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}

.button:focus-visible {
  outline: 3px solid #99f6e4;
  outline-offset: 2px;
}

.button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.primary {
  background: #0f766e;
  color: white;
}

.primary:hover:not(:disabled) {
  background: #115e59;
}

.secondary {
  border-color: #9ca3af;
  background: white;
  color: #1f2937;
}

.danger {
  background: #b91c1c;
  color: white;
}

.large {
  padding: 12px 24px;
  font-size: 1.125rem;
}
```

```tsx
// src/Button.tsx
import type { ComponentProps } from "react";
import { clsx } from "clsx";
import styles from "./Button.module.css";

type Props = ComponentProps<"button"> & {
  variant?: "primary" | "secondary" | "danger";
  size?: "normal" | "large";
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
      className={clsx(
        styles.button,
        styles[variant],
        size === "large" && styles.large,
        className,
      )}
      {...rest}
    />
  );
}

export default Button;
```

```tsx
// src/ButtonDemo.tsx
import { useRef, useState } from "react";
import Button from "./Button";

function ButtonDemo() {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [realClass, setRealClass] = useState("");

  return (
    <>
      <p>
        <Button ref={buttonRef}>Save</Button> <Button variant="secondary">Cancel</Button>{" "}
        <Button variant="danger">Delete</Button> <Button disabled>Disabled</Button>
      </p>
      <p>
        <Button size="large" onClick={() => setRealClass(buttonRef.current?.className ?? "")}>
          Show the real class names of "Save"
        </Button>
      </p>
      <code>{realClass}</code>
    </>
  );
}

export default ButtonDemo;
```

<DemoFrame name="l114-1/ButtonDemo" />

Press the large button. The class isn't `button` any more. It has an additional code that makes it unique.

**How it works:**

```text
Button.module.css          .button { ... }
        │ Vite
        ├──►  CSS:         ._button_x7k2p_1 { ... }
        └──►  TypeScript:  styles = { button: "_button_x7k2p_1", ... }
```

1. `styles` is an object. The key is your name, and the value is the real name.
2. `styles[variant]` works because the names of the variants are the same as the class names.
3. `ComponentProps<"button">` contains all normal properties of a button: `onClick`, `disabled`, `ref` and so on (Lesson 81).
4. `className` can still come from outside, for example for a margin.
5. `type="button"` is the default, so the button never sends a form by accident.

A component like this is the beginning of a **design system**: the look is defined once, and the whole app uses it.

### What TypeScript doesn't know

`styles.buton` (a typing mistake) gives no error. The type is only "an object with texts", so you get `undefined` and no style. If your team needs real checks, there are tools that create types from the CSS files.

### Global values

CSS variables (Lesson 113) work in modules without any change. Put the tokens and the basic rules into one global file, for example `index.css`, and everything else into modules:

```text
src/
├── index.css              global: tokens, body, links
└── components/
    ├── Button.tsx
    ├── Button.module.css  belongs only to Button
    ├── Card.tsx
    └── Card.module.css
```

Now you can delete `Button.tsx` together with its CSS, and be sure that nothing else breaks.

## Nesting: normal CSS can do it now

For many years, people used **Sass** for this. Today, browsers understand it:

```css
.card {
  padding: 16px;

  &:hover {
    border-color: teal;
  }

  .title {
    font-size: 1.25rem;
  }

  @media (width >= 600px) {
    padding: 24px;
  }
}
```

`&` stands for the outer selector. Don't nest deeper than two levels, because the rules become too specific.

## Sass

**Sass** is a language that is compiled into CSS. Many existing projects use it. With Vite, you only install it:

```powershell
npm install --save-dev sass
```

Then rename the file to `.scss` or `.module.scss`:

```scss
/* src/Badge.module.scss */
@use "sass:color";

$colors: (
  "info": #1d4ed8,
  "success": #15803d,
  "warning": #b45309,
);

@mixin pill($padding: 4px) {
  padding: $padding ($padding * 2.5);
  border-radius: 999px;
}

.badge {
  @include pill;
  font-size: 0.875rem;
  font-weight: 600;
}

@each $name, $value in $colors {
  .#{$name} {
    background: color.mix($value, white, 15%);
    color: color.mix($value, black, 85%);
  }
}
```

```tsx
// src/BadgeDemo.tsx
import { clsx } from "clsx";
import styles from "./Badge.module.scss";

const badges = [
  { kind: "info", text: "New" },
  { kind: "success", text: "In stock" },
  { kind: "warning", text: "Only 2 left" },
] as const;

function BadgeDemo() {
  return badges.map(({ kind, text }) => (
    <span key={kind} className={clsx(styles.badge, styles[kind])} style={{ marginRight: 8 }}>
      {text}
    </span>
  ));
}

export default BadgeDemo;
```

<DemoFrame name="l114-2/BadgeDemo" />

| Sass | Meaning | In modern CSS |
| --- | --- | --- |
| `$color: teal` | A variable, replaced during the build | `--color: teal`, works while the app is running |
| Nesting | Rules inside rules | Yes |
| `@mixin` and `@include` | Reusable blocks | Not yet in all browsers |
| `@each`, `@if` | Loops and conditions | No |
| `color.mix(...)` | Calculate colors | `color-mix(...)` |
| `@use` | Load another file | The import in your component |

Old tutorials use `@import` and functions like `darken()`. Both are outdated in Sass. Use `@use` and the module `sass:color`.

**Do you need Sass in a new project?** Usually not. CSS has learned the most important parts.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| The file is called `Button.css` | It must end with `.module.css` |
| `className="button"` | `className={styles.button}` |
| `styles.is-active` | `styles["is-active"]`, or name it `isActive` |
| A `margin` inside `Button` | The place around a component belongs to its **parent** |

The last point is important for reusable components. A button doesn't know if it stands in a form or in a menu, so it shouldn't decide about the space around it.

## Exercises

**Exercise 1.** Write `Card.module.css` and `Card.tsx`. The card has a border and padding, and with the prop `isHighlighted` it has a colored border.

**Exercise 2.** Two components have the class `.title` in their CSS Modules. Is this a problem?

**Exercise 3.** You find this in a code review. What do you say?

```css
.sidebar .list .item .link span { color: gray; }
```

## Solutions

**Exercise 1.**

```css
.card {
  padding: 16px;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
}

.highlighted {
  border-color: #0f766e;
}
```

```tsx
type Props = { isHighlighted?: boolean; children: ReactNode };

function Card({ isHighlighted = false, children }: Props) {
  return (
    <div className={clsx(styles.card, isHighlighted && styles.highlighted)}>{children}</div>
  );
}
```

**Exercise 2.** No. Each one gets its own unique name.

**Exercise 3.** It is much too specific and depends on the exact structure of the HTML. One class for the text, for example `.label`, is enough.
