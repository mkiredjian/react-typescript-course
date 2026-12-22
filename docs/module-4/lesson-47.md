# Lesson 47: Children and composition

Module 4, Chapter 1. The goal is to build components that can contain anything, such as cards, layouts and dialogs. This lesson also reviews Chapter 1.

## The problem

You want a box with a border around different content: once around a product, once around a form. You can't know in advance what will be inside.

HTML solves this naturally: `<div>anything</div>`. React components can do the same.

## The `children` prop

Everything between the opening and the closing tag arrives in a special prop called `children`:

```tsx
// src/Card.tsx
import type { ReactNode } from "react";

type CardProps = {
  children: ReactNode;
};

function Card({ children }: CardProps) {
  return <section className="card">{children}</section>;
}

export default Card;
```

```tsx
// src/App.tsx
import Card from "./Card";

function App() {
  return (
    <main>
      <Card>
        <h3>Laptop</h3>
        <p>$900</p>
      </Card>
      <Card>Only a short text</Card>
    </main>
  );
}

export default App;
```

<LiveDemo name="l47-1/App" />

`Card` doesn't know or care what is inside. It only gives it a place.

## What is `ReactNode`?

`ReactNode` is the type for **everything that React can show**: JSX, text, numbers, arrays, `null`, `undefined` and booleans.

| Type | Accepts | Use it for |
| --- | --- | --- |
| `ReactNode` | Anything React can show | `children` and other content. **The normal choice.** |
| `ReactElement` | Only JSX elements | Rare, special cases |
| `string` | Only text | When you really want only text |

We write `import type`, because `ReactNode` is only a type. Vite projects require this, and it leaves nothing behind in the JavaScript.

## Several places for content

`children` gives you one place. For more places, use normal props with the type `ReactNode`. They are often called **slots**:

```tsx
// src/Panel.tsx
import type { ReactNode } from "react";

type PanelProps = {
  title: string;
  actions?: ReactNode;
  children: ReactNode;
};

function Panel({ title, actions, children }: PanelProps) {
  return (
    <section className="card">
      <header className="row">
        <h3>{title}</h3>
        {actions}
      </header>
      {children}
    </section>
  );
}

export default Panel;
```

```tsx
// src/App.tsx
import Panel from "./Panel";

function App() {
  return (
    <main>
      <Panel title="Your cart" actions={<button>Empty cart</button>}>
        <p>2 products</p>
      </Panel>
      <Panel title="Help">
        <p>Write to support@example.com</p>
      </Panel>
    </main>
  );
}

export default App;
```

<LiveDemo name="l47-2/App" />

`actions` receives JSX, just as other props receive text or numbers. JSX is only a value.

## Composition instead of many options

**Composition** means building bigger things by putting smaller ones together. It often replaces long lists of props.

**Original:** each wish needs another prop.

```tsx
<Dialog
  title="Delete product?"
  text="This can't be undone."
  showIcon
  iconColor="red"
  confirmText="Delete"
  cancelText="Cancel"
/>
```

**Improved:**

```tsx
<Dialog title="Delete product?">
  <WarningIcon />
  <p>This can't be undone.</p>
  <button>Cancel</button>
  <button>Delete</button>
</Dialog>
```

**The difference:** `Dialog` is responsible only for the frame and the title. The person who uses it decides the content, and `Dialog` doesn't change for each new wish.

**Java developers:** you may want to use inheritance here, such as `class WarningDialog extends Dialog`. React developers don't do that. They compose.

## A page layout

The same idea creates the frame of a whole application:

```tsx
// src/PageLayout.tsx
import type { ReactNode } from "react";

type PageLayoutProps = {
  sidebar: ReactNode;
  children: ReactNode;
};

function PageLayout({ sidebar, children }: PageLayoutProps) {
  return (
    <div className="layout">
      <aside>{sidebar}</aside>
      <main>{children}</main>
    </div>
  );
}

export default PageLayout;
```

Every page uses the same frame with different content. Module 7 does this with React Router.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| Writing `<Card>...</Card>`, but nothing appears | The component must show `{children}` |
| `children: string` or `children: JSX.Element` | Use `ReactNode` |
| `import { ReactNode } from "react"` gives an error | Write `import type { ReactNode }` |

## Exercises

**Exercise 1 (coding).** Write `Alert` with `kind` (`"info"`, `"warning"` or `"error"`) and `children`. Show a different symbol for each kind.

**Exercise 2.** Why is `ReactNode` better than `string` for the content of a button?

**Exercise 3 (coding).** Write `Section` with a title, children and an optional footer. The `<footer>` element must not exist when nobody sends a footer.

## Solutions

**Exercise 1**

```tsx
// src/Alert.tsx
import type { ReactNode } from "react";

type AlertKind = "info" | "warning" | "error";

type AlertProps = {
  kind: AlertKind;
  children: ReactNode;
};

const symbols: Record<AlertKind, string> = {
  info: "ℹ️",
  warning: "⚠️",
  error: "❌",
};

function Alert({ kind, children }: AlertProps) {
  return (
    <p className={`alert alert-${kind}`}>
      {symbols[kind]} {children}
    </p>
  );
}

export default Alert;
```

`Record` makes TypeScript check that every kind has a symbol.

**Exercise 2.** A button may contain an icon together with a text. `string` allows only text.

**Exercise 3**

```tsx
// src/Section.tsx
import type { ReactNode } from "react";

type SectionProps = {
  title: string;
  children: ReactNode;
  footer?: ReactNode;
};

function Section({ title, children, footer }: SectionProps) {
  return (
    <section>
      <h2>{title}</h2>
      {children}
      {footer !== undefined && <footer>{footer}</footer>}
    </section>
  );
}

export default Section;
```

## Chapter 1 review

**Key takeaways**

- A component is a function with a capital letter that returns JSX.
- Props are the inputs. They are read-only and flow from parent to child.
- `children` has the type `ReactNode`.
- Prefer composition to long lists of options.

**Terminology**

| Term | Meaning |
| --- | --- |
| Fragment | `<>...</>`, a parent without an HTML element |
| Props | The inputs of a component |
| `children` | The content between the tags |
| Slot | A prop that receives JSX |
| Composition | Building big components from small ones |

**Knowledge assessment**

1. Why must component names start with a capital letter?
2. What does React show for `{true}`?
3. May a component change its own props?
4. What is the type of `children`?

::: details Show the answers
1. React treats lowercase names as HTML elements.
2. Nothing.
3. No.
4. `ReactNode`.
:::
