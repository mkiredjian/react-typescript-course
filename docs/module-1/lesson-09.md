# Lesson 9: The build process

Module 1, Chapter 4. The goal is to understand what `npm run build` creates, and why you never put the development version online.

## Development and production are different

| | Development | Production |
| --- | --- | --- |
| Command | `npm run dev` | `npm run build` |
| For | You | Your users |
| Goal | Fast changes and clear errors | Small files and fast loading |
| Files | Prepared when the browser asks for them | Prepared in advance in the `dist` folder |
| Types checked? | No, only by your editor | Yes |

A **build** turns your source code into files that a normal web server can deliver.

## Run a build

```powershell
npm run build
```

Expected output (your numbers will differ):

```text
> tsc -b && vite build

vite v8.4.5 building client environment for production...
transforming...
✓ 17 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   0.45 kB │ gzip:  0.29 kB
dist/assets/index-DGNrK5qb.css    1.78 kB │ gzip:  0.81 kB
dist/assets/index-D3vR-iVV.js   218.73 kB │ gzip: 68.26 kB

✓ built in 122ms
```

## What happens during a build?

1. **Type checking.** `tsc -b` checks every file and stops if it finds an error.
2. **Transforming.** Types are removed, and JSX becomes function calls.
3. **Bundling.** Many files are joined into a few, so the browser needs fewer requests.
4. **Tree shaking.** Exported code that nobody uses is removed. Imagine shaking a tree so that the dead leaves fall.
5. **Minifying.** Spaces, comments and long names are removed to make the files smaller.

**Before minifying:**

```js
function calculateTotal(price, quantity) {
  // Multiply the price by the quantity
  return price * quantity;
}
```

**After minifying, it looks something like this:**

```js
function c(e,t){return e*t}
```

The result is the same, but the file is smaller.

## The `dist` folder

```text
dist
├── assets/
│   ├── index-D3vR-iVV.js
│   └── index-DGNrK5qb.css
├── favicon.svg
├── icons.svg
└── index.html
```

`dist` is short for "distribution". It is the only folder that you put online. It contains plain HTML, CSS and JavaScript, so the server doesn't need React, TypeScript or Node.js.

**Why the strange names?** `D3vR-iVV` is a **hash**: a short code calculated from the file's content. Browsers save files to avoid downloading them again, which is called **caching**. When your code changes, the hash and the name change too, so browsers download the new file.

**What is gzip?** Servers can compress files before sending them. The `gzip` number is close to what users really download: 68 kB here, not 219 kB. Most of it is React itself.

## When a type error stops the build

Suppose `App.tsx` contains `<Price amount="900" />` and `<Price />`:

```text
src/App.tsx(7,14): error TS2322: Type 'string' is not assignable to type 'number'.
src/App.tsx(8,8): error TS2741: Property 'amount' is missing in type '{}' but required in type 'PriceProps'.
```

`src/App.tsx(7,14)` means line 7, column 14. This is good news: the mistake never reaches your users.

## Test the build on your computer

```powershell
npm run preview
```

```text
  ➜  Local:   http://localhost:4173/
```

This shows the files from `dist`. Use it for a final check before you publish.

Two things to know:

- `preview` doesn't update when you change your code. Run `npm run build` again first.
- It is only for testing. Don't use it as a real web server.

Opening `dist/index.html` with a double-click usually shows a blank page. The file paths start with `/`, and browsers block JavaScript modules loaded directly from the disk. You need a server.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| Uploading the whole project | Upload only the content of `dist` |
| Editing files in `dist` | The next build replaces them. Change `src` instead. |
| Running `vite build` alone to avoid type errors | You are hiding bugs. Fix the errors. |
| Saving `dist` in Git | It can always be created again, and `.gitignore` already skips it |

## Exercises

**Exercise 1.** Which build step finds `amount="900"`? Which step removes your comments?

**Exercise 2 (practice).** Run a build and write down the name of the JavaScript file. Change a word in `App.tsx`, build again and compare. What changed?

**Exercise 3.** A colleague says: "The website is live, but my change isn't there." They changed `src` and uploaded `dist`. What did they forget?

## Solutions

### Exercise 1

Type checking finds the wrong prop. Minifying removes the comments.

### Exercise 2

The hash in the file name changed, because the content changed. The CSS file keeps its name if you didn't change any styles.

### Exercise 3

They didn't run `npm run build` after the change, so `dist` still contained the old version.

## Remember from this lesson

- `npm run build` checks types and creates `dist`.
- `dist` contains ordinary files that any web server can deliver.
- Test with `npm run preview` before you publish.
