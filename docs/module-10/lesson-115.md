# Lesson 115: Layout with Flexbox and Grid

Module 10, Chapter 1. The goal is to place elements exactly where you want them.

## Two tools

| | Flexbox | Grid |
| --- | --- | --- |
| Thinks in | One direction: a row **or** a column | Rows **and** columns |
| The size comes from | The content | The plan in the container |
| Good for | Menus, buttons, a row of cards | Pages, galleries, forms |

Both work in the same way: you write `display: flex` or `display: grid` on the **parent**, and it places its **children**.

## Flexbox

```css
.menu {
  display: flex;
  justify-content: space-between; /* along the direction */
  align-items: center;            /* across the direction */
  gap: 16px;
}
```

```text
flex-direction: row             justify-content  ◄──────────►
┌──────────────────────────────────────────┐
│  ┌────┐        ┌────┐        ┌────┐      │   ▲
│  │ A  │        │ B  │        │ C  │      │   │ align-items
│  └────┘        └────┘        └────┘      │   ▼
└──────────────────────────────────────────┘
```

With `flex-direction: column`, both directions change places. This is the most common source of confusion: `justify-content` always follows the **main direction**.

Play with it:

```css
/* src/playground.css */
.stage {
  display: flex;
  gap: 8px;
  height: 200px;
  margin-top: 16px;
  padding: 8px;
  border: 2px dashed #9ca3af;
}

.stage div {
  display: grid;
  place-items: center;
  padding: 8px 16px;
  border-radius: 8px;
  background: #0f766e;
  color: white;
}

.stage div:nth-child(2) {
  padding-block: 24px;
}
```

```tsx
// src/FlexPlayground.tsx
import { useState } from "react";
import type { CSSProperties } from "react";
import "./playground.css";

const options = {
  flexDirection: ["row", "column"],
  justifyContent: ["flex-start", "center", "flex-end", "space-between", "space-evenly"],
  alignItems: ["stretch", "flex-start", "center", "flex-end"],
} as const;

type Name = keyof typeof options;
const names = Object.keys(options) as Name[];

function FlexPlayground() {
  const [style, setStyle] = useState<CSSProperties>({
    flexDirection: "row",
    justifyContent: "flex-start",
    alignItems: "stretch",
  });

  return (
    <>
      {names.map((name) => (
        <label key={name} style={{ marginRight: 12 }}>
          {name}{" "}
          <select
            value={String(style[name])}
            onChange={(event) => setStyle({ ...style, [name]: event.target.value })}
          >
            {options[name].map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
      ))}
      <div className="stage" style={style}>
        <div>A</div>
        <div>B is taller</div>
        <div>C</div>
      </div>
    </>
  );
}

export default FlexPlayground;
```

<DemoFrame name="l115-1/FlexPlayground" />

### Growing and shrinking

These properties belong to the **children**:

| Property | Meaning |
| --- | --- |
| `flex: 1` | Take all the free space |
| `flex: none` | Keep your size, don't shrink |
| `margin-left: auto` | Push yourself (and everything after you) to the end |
| `flex-wrap: wrap` (on the parent) | Start a new line if there is no space |

A search field with a button: the field has `flex: 1`, and the button keeps its size.

### The three most useful patterns

**Center something:**

```css
.page {
  display: grid;
  place-items: center;
}
```

**The logo on the left, everything else on the right:**

```css
.header { display: flex; align-items: center; gap: 16px; }
.header nav { margin-left: auto; }
```

**A long text next to an icon.** The text should be cut, and not push the icon out:

```css
.row { display: flex; gap: 8px; }
.row .text { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
```

`min-width: 0` is the secret. Normally, a flex child doesn't become smaller than its content.

## Grid

```css
.gallery {
  display: grid;
  grid-template-columns: 200px 1fr 1fr;
  gap: 16px;
}
```

`fr` means "a part of the free space". Here the first column has 200 pixels, and the other two share the rest equally.

### Cards without a media query

```css
grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
```

Read it like this: "As many columns as fit. Each one is at least 200 pixels wide, and they share the rest." This one line replaces several media queries.

### A complete page with areas

```css
/* src/page.css */
.page {
  display: grid;
  grid-template:
    "header header" auto
    "menu   main" 1fr
    "footer footer" auto / 140px 1fr;
  gap: 12px;
  min-height: 320px;
}

.page > * {
  padding: 12px;
  border-radius: 8px;
  background: #f0fdfa;
}

.page header {
  grid-area: header;
  display: flex;
  align-items: center;
  gap: 16px;
}

.page header button {
  margin-left: auto;
}

.page nav {
  grid-area: menu;
}

.page main {
  grid-area: main;
}

.page footer {
  grid-area: footer;
}

.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
  gap: 8px;
}

.cards div {
  padding: 12px;
  border-radius: 8px;
  background: white;
}
```

```tsx
// src/PageLayout.tsx
import { useState } from "react";
import "./page.css";

function PageLayout() {
  const [count, setCount] = useState(4);

  return (
    <div className="page">
      <header>
        <strong>My shop</strong>
        <button onClick={() => setCount(count === 7 ? 1 : count + 1)}>Add a card</button>
      </header>
      <nav>Menu</nav>
      <main>
        <div className="cards">
          {Array.from({ length: count }, (_, index) => (
            <div key={index}>Card {index + 1}</div>
          ))}
        </div>
      </main>
      <footer>Footer</footer>
    </div>
  );
}

export default PageLayout;
```

<DemoFrame name="l115-2/PageLayout" />

The text in `grid-template` is a small **drawing** of the page. To move the menu to the right, you change only the drawing, and not the HTML.

`1fr` in the second row makes the middle part grow, so the footer is always at the bottom.

## Which one do I use?

- Place things **in a line**: Flexbox.
- Place things **in a plan with rows and columns**: Grid.
- Only a distance between elements: `gap`, in both of them. It is better than `margin`, because there is no extra space at the end.

They are often used together: Grid for the page, Flexbox inside the header.

Forget old techniques such as `float` or tables for layouts. You will see them only in very old code.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `justify-content` for the vertical direction in a row | `align-items` |
| `height: 100%` has no effect | The parent has no height. Often `min-height: 100dvh` on the outer element is what you want |
| `align-items: center` on the child | It belongs on the parent. For one child: `align-self` |
| A fixed `width: 400px` | `max-width: 400px`, so that it can shrink |

## Exercises

**Exercise 1.** A dialog has two buttons, "Cancel" and "Save", at the right edge, with 8 pixels between them. Write the CSS of the parent.

**Exercise 2.** Write the grid for a form: the labels are in the first column (as wide as necessary), the fields in the second one (the rest).

**Exercise 3.** Three cards should have equal widths and the same height, also if one contains more text. What do you write?

## Solutions

**Exercise 1.** `display: flex; justify-content: flex-end; gap: 8px;`

**Exercise 2.** `display: grid; grid-template-columns: auto 1fr; gap: 8px;`

**Exercise 3.** `display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px;`. The same height comes for free, because children are stretched by default.
