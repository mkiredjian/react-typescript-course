# Lesson 113: CSS in React

Module 10, Chapter 1. The goal is to know the ways to style a component, and to use CSS variables for colors and spacing.

## How CSS comes into a React app

React creates HTML, and the browser styles it with normal CSS. React has no opinion about how you write it. With Vite, you import a CSS file like a module:

```tsx
import "./product-card.css";
```

Vite puts the content into the page. In the finished app, it becomes one or more `.css` files.

**Important:** the rules are **global**. A class `.title` in this file is valid for the whole app, also for components that don't import it. Lesson 114 solves this.

## The ways to style

| Way | In short | In this course |
| --- | --- | --- |
| CSS files | Normal and global | This lesson |
| `style={{ ... }}` | For single values that are calculated | This lesson |
| CSS Modules | CSS files, but each class belongs to one component | Lesson 114 |
| Tailwind | Many small, finished classes | Lessons 117 and 118 |
| styled-components | CSS inside of TypeScript | Lesson 119 |
| Material UI | Finished components | Lesson 120 |

## `className` with conditions

```css
/* src/card.css */
:root {
  --color-text: #1f2937;
  --color-muted: #6b7280;
  --color-line: #e5e7eb;
  --color-brand: #0f766e;
  --color-sale: #b91c1c;
  --space: 8px;
  --radius: 12px;
}

*,
*::before,
*::after {
  box-sizing: border-box;
}

.product-card {
  max-width: 320px;
  padding: calc(var(--space) * 2);
  border: 1px solid var(--color-line);
  border-radius: var(--radius);
  color: var(--color-text);
}

.product-card--sale {
  border-color: var(--color-sale);
}

.product-card__title {
  margin: 0;
  font-size: 1.25rem;
}

.product-card__price {
  color: var(--color-muted);
}

.product-card--sale .product-card__price {
  color: var(--color-sale);
  font-weight: 700;
}

.stock {
  height: 8px;
  border-radius: 4px;
  background: var(--color-line);
}

.stock__bar {
  width: calc(var(--percent) * 1%);
  height: 100%;
  border-radius: inherit;
  background: var(--color-brand);
  transition: width 0.3s;
}
```

```tsx
// src/ProductCard.tsx
import type { CSSProperties } from "react";
import { clsx } from "clsx";

type Props = { title: string; price: number; isOnSale?: boolean; stockPercent: number };

function ProductCard({ title, price, isOnSale = false, stockPercent }: Props) {
  const stockStyle = { "--percent": stockPercent } as CSSProperties;

  return (
    <article className={clsx("product-card", isOnSale && "product-card--sale")}>
      <h3 className="product-card__title">{title}</h3>
      <p className="product-card__price">€{price}</p>
      <div className="stock">
        <div className="stock__bar" style={stockStyle} />
      </div>
    </article>
  );
}

export default ProductCard;
```

```tsx
// src/CardDemo.tsx
import { useState } from "react";
import ProductCard from "./ProductCard";
import "./card.css";

function CardDemo() {
  const [isOnSale, setIsOnSale] = useState(false);
  const [stock, setStock] = useState(60);

  return (
    <>
      <p>
        <label>
          <input
            type="checkbox"
            checked={isOnSale}
            onChange={(event) => setIsOnSale(event.target.checked)}
          />{" "}
          On sale
        </label>{" "}
        <label>
          Stock{" "}
          <input
            type="range"
            value={stock}
            onChange={(event) => setStock(Number(event.target.value))}
          />
        </label>
      </p>
      <ProductCard title="Desk lamp" price={40} isOnSale={isOnSale} stockPercent={stock} />
    </>
  );
}

export default CardDemo;
```

<DemoFrame name="l113-1/CardDemo" />

### One rule for every project: `box-sizing`

Normally, the browser **adds** the padding and the border to the width. So `width: 300px` with `padding: 16px` gives 332 pixels, and your layout doesn't fit. With `box-sizing: border-box`, the width includes both. That is why these lines are at the beginning of almost every project.

### Joining classes

**Original:**

```tsx
className={"product-card " + (isOnSale ? "product-card--sale" : "") + (isNew ? " new" : "")}
```

**Improved:** the tiny library `clsx` (`npm install clsx`):

```tsx
className={clsx("product-card", isOnSale && "product-card--sale", { new: isNew })}
```

**The difference:** no forgotten spaces, and `false`, `null` and `undefined` are simply left out.

### Names with a system: BEM

`product-card__title` and `product-card--sale` follow the **BEM** pattern: *block*, *element*, *modifier*. Because CSS is global, long names prevent accidents. With CSS Modules you don't need it any more.

## Inline styles

```tsx
<div style={{ width: 120, backgroundColor: "teal" }} />
```

- The value is an **object**. That is why there are two pairs of braces.
- Names are in camelCase: `backgroundColor`, not `background-color`.
- A number means pixels: `width: 120`. Some properties have no unit, such as `opacity` or `lineHeight`.
- The type is `CSSProperties`, so TypeScript finds typing mistakes.

**What inline styles can't do:** `:hover`, `:focus`, media queries, animations. They also always win against your CSS file, which makes later changes difficult.

So use them only for values that you **calculate**, such as a position or a percentage.

### The best of both: a CSS variable

In the demo, React sends only the **number** to CSS:

```tsx
const stockStyle = { "--percent": stockPercent } as CSSProperties;
```

The CSS file decides what to do with it: `width: calc(var(--percent) * 1%)`. So the look stays in the CSS, and the data comes from React. The `as CSSProperties` is necessary, because the type doesn't know your own variables.

## CSS variables as design tokens

```css
:root {
  --color-brand: #0f766e;
  --space: 8px;
}
```

A variable is defined once and used everywhere with `var(--color-brand)`. Such basic values are called **design tokens**. Three advantages:

1. A new brand color is **one** changed line.
2. The design is consistent. There are not twelve kinds of gray.
3. The variables can change while the app is running. Dark mode works exactly like this (Lesson 118).

**A useful rule for spacing:** use only multiples of one number, for example 4, 8, 16, 24, 32. A page looks tidy at once.

## Which rule wins?

If two rules set the same property, the browser decides in this order:

1. `!important` (avoid it)
2. Inline styles
3. The more **specific** selector: `#id` beats `.class`, and `.class` beats `button`
4. If they are equal: the rule that comes **later**

```css
.card .title { color: gray; }  /* two classes: wins */
.title { color: red; }         /* one class */
```

Use only single classes as selectors, and you will almost never have a problem.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `class="card"` | `className` |
| `style="color: red"` | An object: `style={{ color: "red" }}` |
| `style={{ "font-size": 20 }}` | `fontSize` |
| Generic names like `.title` in global CSS | CSS Modules, or BEM |
| `!important` to win a fight | Make the other selector simpler |

## Exercises

**Exercise 1.** A button should have the class `button`, and also `button--large` if `size` is `"large"`, and `button--loading` if `isLoading` is true. Write the `className` with `clsx`.

**Exercise 2.** What is wrong with `<p style={{ color: red, margin-top: 10 }}>`?

**Exercise 3.** An avatar should have a different color for each user. The color comes from the data. How do you send it to CSS?

## Solutions

**Exercise 1.**

```tsx
className={clsx("button", {
  "button--large": size === "large",
  "button--loading": isLoading,
})}
```

**Exercise 2.** `red` needs quotation marks, and `margin-top` must be `marginTop`. Correct: `style={{ color: "red", marginTop: 10 }}`.

**Exercise 3.** With a CSS variable: `style={{ "--avatar-color": user.color } as CSSProperties}`, and in the CSS `background: var(--avatar-color);`.
