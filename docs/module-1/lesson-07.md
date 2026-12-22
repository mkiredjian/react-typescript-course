# Lesson 7: Folder structure

Module 1, Chapter 3. The goal is to know what each file in a new project does, and which ones you will actually change.

## The complete project

```text
shop
├── node_modules/        downloaded packages
├── public/              files copied without changes
│   ├── favicon.svg
│   └── icons.svg
├── src/                 YOUR CODE
│   ├── assets/          images used by your code
│   ├── App.css
│   ├── App.tsx          the main component
│   ├── index.css        styles for the whole app
│   └── main.tsx         the starting point
├── .gitignore
├── .oxlintrc.json       linter settings
├── index.html           the only HTML page
├── package-lock.json    exact package versions
├── package.json         project description
├── tsconfig.json        TypeScript settings
├── tsconfig.app.json
├── tsconfig.node.json
└── vite.config.ts       Vite settings
```

It looks like a lot, but **you will spend almost all your time in `src`**.

## How the app starts

Three files work together:

1. The browser opens `index.html`.
2. `index.html` loads `src/main.tsx`.
3. `main.tsx` tells React to show the `App` component.

### Step 1: `index.html`

```html
<body>
  <div id="root"></div>
  <script type="module" src="/src/main.tsx"></script>
</body>
```

The page contains one empty `div`. React will fill it. An app like this is called a **single-page application (SPA)**: there is one HTML page, and JavaScript changes what it shows.

### Step 2: `src/main.tsx`

```tsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
```

**Line by line:**

1. The imports load React's tools, the styles and your `App` component.
2. `document.getElementById('root')` finds the empty `div`.
3. `!` tells TypeScript: "I am sure this element exists." Without it, TypeScript warns that the result could be `null`, meaning nothing was found.
4. `createRoot(...)` gives React control of that `div`.
5. `.render(...)` shows the content.
6. `StrictMode` turns on extra checks during development. For example, it calls your components twice to find hidden mistakes, so a `console.log` may appear twice. This doesn't happen in production.

You rarely change this file.

### Step 3: `src/App.tsx`

This is your main component. All other components will appear inside it.

## The other files

| File or folder | What it does | Do you edit it? |
| --- | --- | --- |
| `src/assets` | Images that your components import | Yes |
| `public` | Files that keep their exact name, such as the browser tab icon | Sometimes |
| `index.html` | Page title and language | Sometimes |
| `package.json` | Lists packages and scripts | Sometimes |
| `package-lock.json` | Records exact versions | **Never by hand** |
| `node_modules` | The downloaded packages | **Never** |
| `.gitignore` | Tells Git which files to skip | Rarely |
| `vite.config.ts` | Vite's settings | Rarely |
| `tsconfig.*.json` | TypeScript's settings | Rarely |

### `src/assets` or `public`?

| | `src/assets` | `public` |
| --- | --- | --- |
| How you use it | `import logo from "./assets/logo.svg"` | `<img src="/logo.svg" />` |
| Missing file | The build reports an error | You only see a broken image |
| Choose it for | Images in your components (the usual choice) | Files that need a fixed address, such as `robots.txt` |

### Why three `tsconfig` files?

Your project contains two kinds of code. The files in `src` run in the browser, so they can use `document`. The file `vite.config.ts` runs in Node.js, so it can't.

- `tsconfig.app.json` has the settings for `src`.
- `tsconfig.node.json` has the settings for `vite.config.ts`.
- `tsconfig.json` only points to the other two.

## What about `components`, `hooks` and `pages`?

Many projects add folders like these. **Don't create them yet.** Empty folders don't organize anything. We add each folder when we have files for it, and Module 14 teaches complete project architecture.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| Changing code inside `node_modules` | Your change is lost at the next install. Never edit it. |
| Sending `node_modules` to a colleague or to Git | Share the project without it. They run `npm install`. |
| Putting secret keys in `public` or `src` | Everything there can reach the browser, so anyone can read it. Module 13 explains the alternatives. |

## Exercises

**Exercise 1.** Put these in the correct order: `App` is shown, `main.tsx` runs, the browser opens `index.html`, React takes control of `#root`.

**Exercise 2.** Change the text in the browser tab to `My shop`.

**Exercise 3.** Delete the `node_modules` folder, then make the project work again.

**Exercise 4.** In `index.html`, change `id="root"` to `id="app"`. What happens? Then change it back.

## Solutions

### Exercise 1

The browser opens `index.html`, `main.tsx` runs, React takes control of `#root`, and `App` is shown.

### Exercise 2

In `index.html`, change the `<title>` element to `<title>My shop</title>`.

### Exercise 3

Stop the server with `Ctrl+C`, delete the folder and run `npm install`. npm reads `package.json` and `package-lock.json` and downloads everything again. This is also a common way to repair a broken installation.

### Exercise 4

The page is blank, and the console says that the target container is not a DOM element. `main.tsx` looks for `root` and finds nothing. The `!` silenced TypeScript's warning, but it didn't make the element exist.

## Remember from this lesson

- `index.html` loads `main.tsx`, which shows `App.tsx`.
- Your code lives in `src`.
- Never edit `node_modules` or `package-lock.json` by hand.
