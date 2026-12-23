# Lesson 117: Tailwind CSS

Module 10, Chapter 2. The goal is to style components without writing CSS files.

## The idea

**Tailwind** gives you hundreds of small classes. Each one does exactly **one** thing:

```tsx
<button className="rounded-lg bg-teal-700 px-4 py-2 font-semibold text-white hover:bg-teal-800">
  Save
</button>
```

| Class | CSS |
| --- | --- |
| `rounded-lg` | `border-radius: 0.5rem` |
| `bg-teal-700` | A dark green background |
| `px-4` | Padding left and right: 4 × 0.25rem = 1rem |
| `py-2` | Padding top and bottom: 0.5rem |
| `font-semibold` | `font-weight: 600` |
| `hover:bg-teal-800` | A darker background, only when the mouse is over it |

Many people don't like this at first sight: "That looks like inline styles!" But there are important differences:

| | Inline styles | Tailwind |
| --- | --- | --- |
| Hover, focus, media queries | No | Yes |
| Any value | Yes, so the design becomes chaotic | A fixed scale, so everything fits together |
| CSS in the finished app | – | Only the classes that you use |

### Why do so many teams use it?

- You don't have to invent names like `product-card__title-wrapper`.
- You see the look and the structure in one place.
- If you delete a component, its style is gone too.
- The CSS file stops growing, because the same small classes are used again and again.

The price: long lines in your JSX, and you have to learn the names.

## Installation with Vite

```powershell
npm install tailwindcss @tailwindcss/vite
```

```ts
// vite.config.ts
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
});
```

```css
/* src/index.css */
@import "tailwindcss";
```

That is all. Import `index.css` once in `main.tsx`.

**This is version 4.** Older tutorials (version 3) use a file `tailwind.config.js`, PostCSS, and three lines with `@tailwind base;`. You don't need any of this now. The configuration is in the CSS file.

Also install the VS Code extension **Tailwind CSS IntelliSense**. It suggests the classes and shows their CSS when you point at them. Without it, Tailwind is no fun.

## Example

```tsx
// src/RecipePage.tsx
import "./index.css";

const recipes = [
  { title: "Lentil soup", minutes: 35, level: "Easy", color: "from-amber-200 to-orange-500" },
  { title: "Tabbouleh", minutes: 25, level: "Easy", color: "from-lime-200 to-green-600" },
  { title: "Dolma", minutes: 90, level: "Medium", color: "from-emerald-200 to-teal-700" },
];

function RecipePage() {
  return (
    <main className="mx-auto max-w-5xl text-stone-800">
      <h1 className="text-2xl font-bold md:text-4xl">Recipes</h1>
      <p className="mt-1 text-stone-600">Three ideas for tonight</p>

      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {recipes.map((recipe) => (
          <li
            key={recipe.title}
            className="group overflow-hidden rounded-2xl border border-stone-200 shadow-sm transition hover:shadow-lg"
          >
            <div className={`h-28 bg-linear-to-br ${recipe.color}`} />
            <div className="flex items-start justify-between gap-2 p-4">
              <div>
                <h2 className="font-semibold group-hover:text-teal-700">{recipe.title}</h2>
                <p className="text-sm text-stone-600">{recipe.minutes} minutes</p>
              </div>
              <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-medium">
                {recipe.level}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}

export default RecipePage;
```

<DemoFrame name="l117-1/RecipePage" sizes />

Change the size, and move the mouse over a card.

## The system behind the names

You don't have to learn all the classes by heart. Learn the pattern:

**Distances:** one step is `0.25rem`, which is 4 pixels.

| Class | Meaning |
| --- | --- |
| `p-4`, `px-4`, `pt-4` | Padding: all sides, left and right, top |
| `m-4`, `mx-auto`, `mt-4` | Margin |
| `gap-4` | Distance in Flexbox and Grid |
| `w-32`, `w-full`, `max-w-md` | Width |
| `size-10` | Width and height together |

**Layout:** `flex`, `items-center`, `justify-between`, `grid`, `grid-cols-3`, `flex-1`, `min-w-0`. These are the same ideas as in Lesson 115, only shorter.

**Text and colors:** `text-sm`, `text-2xl`, `font-bold`, `text-stone-600`, `bg-white`, `border-stone-200`. Colors go from 50 (very light) to 950 (almost black).

## Prefixes: when does a class work?

```text
md:hover:bg-teal-800
│   │     └─ the class
│   └─ only when the mouse is over it
└─ only from 768 pixels
```

| Prefix | Condition |
| --- | --- |
| `sm:` `md:` `lg:` `xl:` | From 640, 768, 1024, 1280 pixels |
| `hover:` `focus-visible:` `active:` `disabled:` | The state of the element |
| `group-hover:` | The mouse is over a **parent** with the class `group` |
| `first:` `last:` `odd:` | The position in a list |
| `aria-pressed:` | The element has `aria-pressed="true"` |
| `dark:` | Dark mode (next lesson) |
| `@md:` | The size of the parent, with `@container` on it |

**Tailwind is mobile first.** `text-2xl md:text-4xl` means: normally `text-2xl`, and from 768 pixels `text-4xl`. A common mistake is to use `sm:` for "small screens". It means "from 640 pixels **and larger**".

## Your own values

For a single exception, write the value into square brackets:

```tsx
<div className="top-[117px] grid-cols-[200px_1fr] bg-[#1da1f2]" />
```

An underscore stands for a space. If you use the same value three times, define it as a token:

```css
@import "tailwindcss";

@theme {
  --color-brand: #0f766e;
  --font-display: "Georgia", serif;
}
```

Now the classes `bg-brand`, `text-brand`, `border-brand` and `font-display` exist.

## The most important trap: names must be complete

Tailwind reads your files as **plain text** and looks for class names. It doesn't run your code.

**Original:**

```tsx
<p className={`text-${color}-700`}>...</p> // ❌ Tailwind never sees "text-red-700"
```

**Improved:**

```tsx
const colors = {
  error: "text-red-700",
  success: "text-green-700",
};

<p className={colors[status]}>...</p> // ✅
```

**The difference:** in the second version, the complete names are in the file. In the example above, `color: "from-amber-200 to-orange-500"` works for the same reason.

This mistake is hard to find, because there is no error. The style is simply missing. Sometimes it even works by accident, because another file uses the same class.

## Too many classes?

If a line is repeated, don't invent a new CSS class. Make a **component**:

```tsx
function Badge({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-medium">{children}</span>
  );
}
```

React already has the right tool for repeated things. The next lesson continues with this.

For a consistent order of the classes, install `prettier-plugin-tailwindcss`. It sorts them when you save.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| Class names from parts | Complete names in an object |
| `sm:` for phones | Write the phone version without a prefix |
| `<h1>` looks like normal text | That is intended: Tailwind removes the default styles. Add `text-2xl font-bold` |
| Two classes for the same property: `p-2 p-4` | The order in the text doesn't matter. Use only one (see Lesson 118) |

## Exercises

**Exercise 1.** Translate into Tailwind:

```css
display: flex;
align-items: center;
gap: 0.5rem;
padding: 1rem;
border-radius: 0.5rem;
```

**Exercise 2.** What do you see on a phone and on a computer? `<nav className="hidden md:flex">`

**Exercise 3.** Why does this button have no color?

```tsx
<button className={`bg-${isDanger ? "red" : "teal"}-700 text-white`}>Go</button>
```

## Solutions

**Exercise 1.** `flex items-center gap-2 rounded-lg p-4`

**Exercise 2.** On a phone, nothing. From 768 pixels, the menu is visible as a flex row.

**Exercise 3.** The complete names don't appear in the file. Write `isDanger ? "bg-red-700" : "bg-teal-700"`.
