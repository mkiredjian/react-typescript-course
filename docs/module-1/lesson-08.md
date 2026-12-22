# Lesson 8: package.json and dependencies

Module 1, Chapter 3. The goal is to read `package.json` with confidence, and to add, update and remove packages. This lesson also reviews Chapter 3.

## What is `package.json`?

It describes your project: its name, its commands and the packages it needs. This is the file from our `shop` project:

```json
{
  "name": "shop",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "lint": "oxlint",
    "preview": "vite preview"
  },
  "dependencies": {
    "react": "^19.3.1",
    "react-dom": "^19.3.1"
  },
  "devDependencies": {
    "@types/node": "^26.6.12",
    "@types/react": "^19.3.4",
    "@types/react-dom": "^19.3.0",
    "@vitejs/plugin-react": "^6.3.1",
    "oxlint": "^1.98.0",
    "typescript": "~7.1.2",
    "vite": "^8.4.5"
  }
}
```

**The first lines:**

| Line | Meaning |
| --- | --- |
| `"name"` | The project's name |
| `"private": true` | Prevents you from publishing the project to npm by accident |
| `"version"` | Your project's own version |
| `"type": "module"` | Use modern `import` and `export` (Lesson 24) |

## Scripts

A script is a short name for a command. `npm run build` runs `tsc -b && vite build`.

| Script | What it does |
| --- | --- |
| `npm run dev` | Starts the development server |
| `npm run build` | Checks the types, then creates the production files |
| `npm run lint` | Looks for suspicious code |
| `npm run preview` | Shows the production files on your computer |

`&&` means "continue only if the first command succeeded". That is why a type error stops the build.

## Two groups of packages

| Group | Contains | Example |
| --- | --- | --- |
| `dependencies` | Code that your app uses while it runs | `react` |
| `devDependencies` | Tools for you, the developer | `typescript`, `vite` |

**Two packages called React?** `react` contains components, state and hooks. `react-dom` connects React to the browser. Mobile apps use `react-native` in place of `react-dom`.

**What is `@types/react`?** React itself is not written in TypeScript. This separate package describes React's types. Many modern libraries include their own types, so they don't need one.

## Install, update and remove

```powershell
npm install zustand
npm install --save-dev prettier
npm uninstall zustand
npm outdated
npm update
```

1. The first command adds a package to `dependencies`.
2. `--save-dev` adds it to `devDependencies`. The short form is `-D`.
3. `uninstall` removes a package.
4. `outdated` lists the packages that have newer versions. If it prints nothing, everything is up to date.
5. `update` installs newer versions, but only within the allowed range.

## Version numbers

Most packages use **semantic versioning**: `major.minor.patch`. For React `19.3.1`:

| Part | Number | Changes when |
| --- | --- | --- |
| Major | 19 | Something may stop working with your code |
| Minor | 3 | New features are added, and old code still works |
| Patch | 1 | Bugs are fixed |

The symbol in front of a version is a **range**:

| Written | npm may install |
| --- | --- |
| `^19.3.1` | 19.3.1 or later, but not 20 |
| `~7.1.2` | 7.1.2 or later, but not 7.2 |
| `19.3.1` | Only 19.3.1 |

TypeScript uses the stricter `~` because its minor versions can report new errors in existing code.

## Why is there also a `package-lock.json`?

`package.json` contains ranges, so two people could receive different versions. `package-lock.json` records the **exact** version of every package, including the packages that your packages need.

- Always save it in Git together with `package.json`.
- Never edit it by hand.
- On a build server, use `npm ci`. It installs exactly what the lock file says, and stops if the two files don't match.

## How to choose a package

Every package is code that you trust and must maintain. Before you install one, ask:

1. Can I write this in a few simple lines?
2. Was it updated recently, and do many people use it?
3. Does it support TypeScript?
4. How much does it add to the download size?

Check the spelling as well. Attackers sometimes publish harmful packages with names that look like popular ones.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| Deleting `package-lock.json` whenever something fails | This may change many versions at once. First delete `node_modules` and run `npm install`. |
| Running `npm audit fix --force` without reading | It can install new major versions that break your app. Read the report first. |
| Installing a project package with `-g` | `-g` installs it for your whole computer, so your colleagues won't get it. |

## Exercises

**Exercise 1.** Which versions may `^2.4.0` install: 2.4.7, 2.9.0, 3.0.0?

**Exercise 2.** Where does each package belong: a date library used on the page, a test tool, React Router?

**Exercise 3 (practice).** Add a script called `check` that only checks the types. Then run it.

**Exercise 4.** Your app works, but your colleague gets an error after `npm install`. They received the project without `package-lock.json`. What may have happened?

## Solutions

### Exercise 1

2.4.7 and 2.9.0. The `^` symbol doesn't allow a new major version, so 3.0.0 is not possible.

### Exercise 2

The date library and React Router go into `dependencies`, because the running app uses them. The test tool goes into `devDependencies`.

### Exercise 3

Add this line inside `"scripts"`, and check the commas:

```json
"check": "tsc -b"
```

Run it with `npm run check`. If it prints no errors, the types are correct.

### Exercise 4

npm chose newer versions that the ranges allow, and one of them behaves differently. With the lock file, both of you would have the same versions.

## Chapter 3 review

**Key takeaways**

- Vite creates and runs the project.
- `index.html` → `main.tsx` → `App.tsx` is how every page starts.
- `package.json` contains ranges, and `package-lock.json` contains exact versions.

**Terminology**

| Term | Meaning |
| --- | --- |
| Development server | A local website that updates while you work |
| HMR | Replacing changed code without reloading the page |
| SPA | One HTML page that JavaScript changes |
| Dependency | A package that your project needs |
| Semantic versioning | The `major.minor.patch` system |

**Knowledge assessment**

1. Which file does the browser open first?
2. Why should Git not contain `node_modules`?
3. What is the difference between `^` and `~`?
4. Why might a `console.log` in a component appear twice during development?

::: details Show the answers
1. `index.html`.
2. It is very large, and anyone can create it again with `npm install`.
3. `^` allows new minor and patch versions. `~` allows only new patch versions.
4. `StrictMode` calls components twice in development to find hidden mistakes.
:::
