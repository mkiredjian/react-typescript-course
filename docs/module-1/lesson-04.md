# Lesson 4: Node.js and npm on Windows

Module 1, Chapter 2. The goal is to install Node.js, understand what it is, and run your first JavaScript file.

## What is Node.js?

**Node.js is a program that runs JavaScript outside the browser.**

Originally, JavaScript only ran inside web pages. Node.js lets it run on your computer, like a Java or Python program.

**Why do we need it if React runs in the browser?** Because the *tools* need it. Vite, TypeScript and the test tools are JavaScript programs, and Node.js runs them.

| | Browser | Node.js |
| --- | --- | --- |
| Runs JavaScript | Yes | Yes |
| Has a page and a DOM | Yes | No |
| Can read files on your disk | No, except files the user selects | Yes |
| We use it for | Running the React app | Running the development tools |

## What is npm?

**npm** (Node Package Manager) is installed together with Node.js. It does two jobs:

1. It downloads **packages**: code that other people have published, such as React.
2. It runs your project's **scripts**: short commands such as `npm run dev`.

If you know Java, npm is similar to Maven. The file `package.json` plays the role of `pom.xml`, and the npm registry plays the role of Maven Central.

## Install Node.js

Choose the **LTS** version. LTS means "long-term support": it is stable and receives fixes for a long time. At the time of writing, this is version 26.

**Option A: the installer**

1. Open [nodejs.org](https://nodejs.org/en/download).
2. Download the Windows Installer (`.msi`) of the LTS version.
3. Run it and keep the default options.

**Option B: one command**

Open PowerShell and run:

```powershell
winget install OpenJS.NodeJS.LTS
```

`winget` is the Windows package manager.

## Check the installation

Close every open terminal, open a new one, and run:

```powershell
node -v
npm -v
```

You should see two version numbers, for example:

```text
v26.15.1
11.12.0
```

Your exact numbers may be different. Vite 8 needs Node.js 20.19 or later in the 20 series, or 22.12 or later.

::: tip Why a new terminal?
Windows gives a terminal its list of program folders (the `PATH`) when it opens. A terminal that was already open doesn't know about Node.js yet.
:::

## Run your first JavaScript file

Create a folder and open it:

```powershell
mkdir C:\dev\practice
cd C:\dev\practice
```

Create a file called `hello.js` with this content:

```js
const name = "React";

console.log("Hello, " + name);
console.log(2 + 3);
```

Run it with `node hello.js`.

Expected output:

```text
Hello, React
5
```

**Line by line:**

1. `const name = "React"` stores text under the name `name`.
2. `console.log(...)` prints a value.
3. The last line calculates `2 + 3` and prints the result.

We will use this folder for all of Module 2.

## The commands you will use

| Command | What it does |
| --- | --- |
| `node file.js` | Runs a JavaScript file |
| `npm install` | Downloads all packages that the project needs |
| `npm install zod` | Adds one package to the project |
| `npm run dev` | Runs the script called `dev` |
| `npx tsc` | Runs a tool that is installed in the project |

**npm vs npx:** `npm` manages packages, and `npx` runs a program from a package.

## Common problems on Windows

| Problem | Cause and fix |
| --- | --- |
| `'node' is not recognized` | The terminal was open before the installation. Open a new one. If that fails, install Node.js again. |
| `npm.ps1 cannot be loaded because running scripts is disabled` | A PowerShell security setting. The simplest fix is to use Command Prompt (`cmd`). Or run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` in PowerShell, which allows local scripts for your user. On a company computer, ask your administrator first. |
| Very slow installs, or `EPERM` errors | Antivirus software or OneDrive may be locking files. Keep projects outside OneDrive, for example in `C:\dev`. |

## Exercises

**Exercise 1.** Explain to a colleague why you need Node.js, even though React runs in the browser.

**Exercise 2 (coding).** Create `age.js`. Store a birth year in one constant and the current year in another. Print `You are about 36 years old.` using your own numbers.

**Exercise 3.** Add the line `console.log(document.title);` to `hello.js` and run it. What happens, and why?

## Solutions

### Exercise 1

The development tools, such as Vite and TypeScript, are JavaScript programs that run on your computer. Node.js runs them. The user of your finished app doesn't need Node.js.

### Exercise 2

```js
const birthYear = 1990;
const currentYear = 2026;

console.log("You are about " + (currentYear - birthYear) + " years old.");
```

Expected output:

```text
You are about 36 years old.
```

The parentheses matter. They calculate the subtraction before the text is joined.

### Exercise 3

The program stops with `ReferenceError: document is not defined`. `document` belongs to the browser, and Node.js has no page.

## Remember from this lesson

- Node.js runs JavaScript on your computer, and our tools depend on it.
- npm downloads packages and runs scripts.
- Install the LTS version, then open a new terminal.
