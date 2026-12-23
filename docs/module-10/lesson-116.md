# Lesson 116: Responsive design

Module 10, Chapter 1. The goal is to build pages that work on a phone, a tablet and a large screen.

## The idea: mobile first

More than half of all visits to websites come from phones. So start with the **small** screen, and add rules when there is more space:

```css
.cards {
  display: grid;
  gap: 16px;                 /* for everybody: one column */
}

@media (width >= 700px) {
  .cards {
    grid-template-columns: 1fr 1fr;
  }
}

@media (width >= 1100px) {
  .cards {
    grid-template-columns: repeat(3, 1fr);
  }
}
```

A **media query** is a condition: "only if the window is at least 700 pixels wide". Such a border is called a **breakpoint**.

You will also see the older form `@media (min-width: 700px)`. It means the same.

**Why not start with the large screen?** The small version is the simplest one: everything is below each other, and HTML does this by itself. If you start with the large version, you spend your time with removing rules again.

Without this line in `index.html`, phones pretend to have a large screen. Vite adds it for you:

```html
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
```

## Example: a shop page

```css
/* src/shop.css */
.shop {
  --space: 16px;
  max-width: 1100px;
  margin-inline: auto;
}

.shop h1 {
  margin: 0;
  font-size: clamp(1.5rem, 1rem + 2.5vw, 3rem);
}

.shop header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space);
}

.shop .layout {
  display: grid;
  gap: var(--space);
  margin-top: var(--space);
}

.shop .filters {
  display: flex;
  gap: 8px;
  overflow-x: auto;
}

.shop .filters button {
  flex: none;
  min-height: 44px;
  padding: 0 16px;
  border: 1px solid #9ca3af;
  border-radius: 999px;
  background: white;
  font: inherit;
}

.shop .cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: var(--space);
  margin: 0;
  padding: 0;
  list-style: none;
}

.shop .cards li {
  overflow: hidden;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
}

.shop .picture {
  aspect-ratio: 4 / 3;
  background: linear-gradient(135deg, var(--from), var(--to));
}

.shop .cards p {
  margin: 0;
  padding: 12px;
}

@media (width >= 700px) {
  .shop {
    --space: 24px;
  }

  .shop .layout {
    grid-template-columns: 160px 1fr;
  }

  .shop .filters {
    flex-direction: column;
  }
}
```

```tsx
// src/ShopPage.tsx
import type { CSSProperties } from "react";
import "./shop.css";

const categories = ["All", "Lamps", "Desks", "Chairs", "Shelves"];
const products = [
  { name: "Desk lamp", price: 40, from: "#fde68a", to: "#f59e0b" },
  { name: "Oak desk", price: 320, from: "#d6d3d1", to: "#78716c" },
  { name: "Office chair", price: 180, from: "#99f6e4", to: "#0f766e" },
  { name: "Wall shelf", price: 60, from: "#bfdbfe", to: "#1d4ed8" },
];

function ShopPage() {
  return (
    <div className="shop">
      <header>
        <h1>Furniture for your office</h1>
        <a href="#cart">Cart (2)</a>
      </header>
      <div className="layout">
        <div className="filters" role="group" aria-label="Category">
          {categories.map((category) => (
            <button key={category}>{category}</button>
          ))}
        </div>
        <ul className="cards">
          {products.map(({ name, price, from, to }) => (
            <li key={name}>
              <div
                className="picture"
                style={{ "--from": from, "--to": to } as CSSProperties}
              />
              <p>
                <strong>{name}</strong>
                <br />€{price}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default ShopPage;
```

<DemoFrame name="l116-1/ShopPage" sizes />

Use the buttons above the demo. On the phone, the filters are a row that you can scroll. From 700 pixels, they stand on the left.

**What does the work?**

| Technique | Effect |
| --- | --- |
| `auto-fit` and `minmax` | The number of columns changes by itself |
| `flex-wrap: wrap` | The cart moves below the title if necessary |
| `clamp(1.5rem, 1rem + 2.5vw, 3rem)` | The title grows with the window, but never below or above the limits |
| `max-width` with `margin-inline: auto` | On a huge screen, the page stays readable and in the center |
| `aspect-ratio` | The picture keeps its shape, and nothing jumps while it is loading |
| One media query | Only for the real change of the layout |

Good responsive CSS needs **few** breakpoints. Don't choose them for a certain phone. Make the window slowly smaller, and add a breakpoint where your design looks bad.

## Container queries

A media query asks for the size of the **window**. But a card in a narrow side column has little space also on a large screen. A **container query** asks for the size of the **parent**:

```css
/* src/profile.css */
.slot {
  container-type: inline-size;
}

.profile {
  display: grid;
  gap: 12px;
  padding: 16px;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  text-align: center;
  justify-items: center;
}

.profile .avatar {
  width: 64px;
  aspect-ratio: 1;
  border-radius: 50%;
  background: #0f766e;
}

.profile p {
  margin: 0;
}

@container (width >= 320px) {
  .profile {
    grid-template-columns: auto 1fr;
    align-items: center;
    justify-items: start;
    text-align: left;
  }
}
```

```tsx
// src/ContainerDemo.tsx
import { useState } from "react";
import "./profile.css";

function Profile() {
  return (
    <article className="profile">
      <div className="avatar" />
      <p>
        <strong>Anna Petrosyan</strong>
        <br />
        Frontend developer
      </p>
    </article>
  );
}

function ContainerDemo() {
  const [width, setWidth] = useState(240);

  return (
    <>
      <label>
        Width of the parent: {width}px{" "}
        <input
          type="range"
          min={180}
          max={480}
          value={width}
          onChange={(event) => setWidth(Number(event.target.value))}
        />
      </label>
      <div className="slot" style={{ width, maxWidth: "100%", marginTop: 16 }}>
        <Profile />
      </div>
    </>
  );
}

export default ContainerDemo;
```

<DemoFrame name="l116-2/ContainerDemo" />

Move the slider over 320 pixels. The window has the same size, but the component changes.

This fits perfectly to React: the component brings its own rules and works in every place. **Use media queries for the page, and container queries for components.**

## Units

| Unit | Relative to | Use it for |
| --- | --- | --- |
| `px` | Nothing | Borders, small distances |
| `rem` | The font size of the page (usually 16px) | Font sizes |
| `%`, `fr` | The parent | Widths |
| `vw`, `dvh` | The window | Large titles, full height |
| `ch` | The width of a character | `max-width: 65ch` for readable texts |

**Font sizes in `rem`:** some people set a larger font in their browser because they don't see well. `rem` respects this, and `px` doesn't.

`dvh` is the visible height on phones, where the address bar appears and disappears. The older `vh` is too large there.

## Pictures

```tsx
<img
  src="/lamp-800.jpg"
  srcSet="/lamp-400.jpg 400w, /lamp-800.jpg 800w, /lamp-1600.jpg 1600w"
  sizes="(width >= 700px) 33vw, 100vw"
  width={800}
  height={600}
  loading="lazy"
  alt="A black desk lamp"
/>
```

- `srcSet` offers several sizes, and `sizes` tells the browser how large the picture will be. The phone loads only the small file.
- `width` and `height` reserve the space, so the text doesn't jump. In the CSS, add `img { max-width: 100%; height: auto; }`.
- `loading="lazy"` loads the picture only when it is almost visible. Don't use it for the large picture at the top.

## Fingers are not a mouse

- Buttons should be about **44 pixels** high, with some space between them.
- There is no `:hover` on a phone. Never hide important things behind it.
- `inputMode="numeric"` and `type="email"` open the correct keyboard.
- Text fields need a font size of at least 16 pixels. Otherwise the iPhone zooms into the page.

## Do I need JavaScript for this?

Almost never. With `useSyncExternalStore` and `window.matchMedia` you can read the size of the window in React. Do this only if you need **different components**, for example a table on a large screen and cards on a phone. For everything else, CSS is faster and doesn't flicker.

## How to test

1. In Chrome, press `F12` and then `Ctrl+Shift+M`. Drag the edge **slowly**, and don't only choose finished devices.
2. Zoom to 200 % with `Ctrl` and `+`. The page must still be usable.
3. Use a real phone at the end: `npm run dev -- --host` shows an address for your local network.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| The page can be scrolled sideways | Something has a fixed width. Look for it with the DevTools |
| Ten breakpoints | `auto-fit`, `flex-wrap`, `clamp` |
| `user-scalable=no` in the viewport line | Remove it. Some people need to zoom |
| Only tested in Chrome on a computer | Use a real phone |

## Exercises

**Exercise 1.** Write the CSS: one column on small screens, and from 900 pixels a main column (two parts) and a side column (one part).

**Exercise 2.** Media query or container query? (a) The menu of the page becomes a menu button. (b) A product card appears in the main list and in a narrow "You may also like" column.

**Exercise 3.** A text on a very wide screen is hard to read. Which line helps?

## Solutions

**Exercise 1.**

```css
.layout {
  display: grid;
  gap: 24px;
}

@media (width >= 900px) {
  .layout {
    grid-template-columns: 2fr 1fr;
  }
}
```

**Exercise 2.** (a) Media query, because it depends on the window. (b) Container query, because it depends on the place.

**Exercise 3.** `max-width: 65ch;`

## Chapter 1 review

**Key takeaways**

- Keep the look in CSS, and send only values from React, for example as a CSS variable.
- CSS Modules give each component its own class names.
- Flexbox is for one direction, and Grid for rows and columns.
- Start with the small screen, and add as few breakpoints as possible.

**Terminology**

| Term | Meaning |
| --- | --- |
| Design token | A named basic value, for example a color |
| Specificity | The rule that decides which selector wins |
| CSS Module | A CSS file whose class names are made unique |
| Mobile first | Start with the small screen |
| Breakpoint | The width where the layout changes |
| Container query | A condition about the size of the parent |

**Knowledge assessment**

1. When is the `style` property a good choice?
2. Why shouldn't a button have its own `margin`?
3. What does `repeat(auto-fit, minmax(200px, 1fr))` do?
4. Why are font sizes in `rem` better than in `px`?

::: details Show the answers
1. For values that are calculated in React. Best together with a CSS variable.
2. It doesn't know where it is used. The parent decides about the distances.
3. It creates as many columns as fit, each at least 200 pixels wide.
4. They respect the font size that the user has chosen in the browser.
:::
