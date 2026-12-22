# Lesson 6: Creating a project with Vite and running it

Module 1, Chapter 3. The goal is to create a real React + TypeScript project, start it and change it.

## Why do we need Vite?

Browsers can't run `.tsx` files directly. Someone must remove the types, change the JSX and connect all your files. **Vite does this for you.** It gives you:

- a ready-made starting project,
- a **development server**: a small website that runs on your own computer,
- **Hot Module Replacement (HMR)**: when you save a file, the page updates without a full reload,
- a production build, which Lesson 9 explains.

Older tutorials use **Create React App**. It was officially deprecated in 2025, so don't start new projects with it.

## Create the project

Open a terminal and run:

```powershell
cd C:\dev
npm create vite@latest shop
```

Vite asks a few questions. Choose:

1. **Framework:** React
2. **Variant:** TypeScript

If it asks about a linter, keep the default, Oxlint. If it offers to install and start the project immediately, choose **No** this time, so that you can learn each step.

**What the command means:**

| Part | Meaning |
| --- | --- |
| `npm create vite` | Download and run Vite's project creator |
| `@latest` | Use the newest version |
| `shop` | The name of the new folder |

## Install and start

```powershell
cd shop
npm install
npm run dev
```

1. `cd shop` moves into the new folder.
2. `npm install` downloads React, TypeScript, Vite and everything they need.
3. `npm run dev` starts the development server.

You should see something like this:

```text
  VITE v8.4.5  ready in 225 ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
```

Hold `Ctrl` and click the address. Your first React app opens in the browser.

- **localhost** means "this computer". Nobody else can see the page.
- **5173** is the port, a numbered door on your computer. If it is already in use, Vite chooses the next one.

**Keep this terminal open.** The server stops when you close it. To stop it yourself, press `Ctrl+C`. For other commands, open a second terminal.

## Make your first change

Open the project with `code .` and replace everything in `src/App.tsx`:

```tsx
// src/App.tsx
import { useState } from "react";

function App() {
  const [likes, setLikes] = useState(0);

  return (
    <main>
      <h1>My shop</h1>
      <button onClick={() => setLikes(likes + 1)}>Likes: {likes}</button>
    </main>
  );
}

export default App;
```

Save the file and look at the browser. The page has already changed.

### See HMR in action

1. Click the button until it says `Likes: 5`.
2. In the code, change `My shop` to `My first shop`.
3. Save.

The title changes, and the button **still says 5**. Vite replaced only the changed code, and React kept the state. If you refresh the page with `F5`, the counter goes back to 0, because state lives in the browser's memory.

## Common problems

| Problem | Fix |
| --- | --- |
| `Could not read package.json` | You are in the wrong folder. Run `cd shop` first. |
| `'vite' is not recognized` | You forgot `npm install`. |
| The page doesn't change | Did you save? Is the server still running? Look for errors in its terminal. |
| Blank white page | Press `F12` and read the red message in the **Console** tab. |

## Exercises

**Exercise 1.** What does each command do: `npm create vite@latest`, `npm install`, `npm run dev`? Which ones do you run only once per project?

**Exercise 2 (coding).** Add a "Reset" button that sets the likes back to 0.

**Exercise 3.** Delete the last `}` in `App.tsx` and save. What do you see in the browser? Then put it back.

## Solutions

### Exercise 1

- `npm create vite@latest` creates the project files. You run it once.
- `npm install` downloads the packages. You run it once, and again when the dependencies change or on a new computer.
- `npm run dev` starts the server. You run it every time you work on the project.

### Exercise 2

```tsx
// src/App.tsx
import { useState } from "react";

function App() {
  const [likes, setLikes] = useState(0);

  return (
    <main>
      <h1>My shop</h1>
      <button onClick={() => setLikes(likes + 1)}>Likes: {likes}</button>
      <button onClick={() => setLikes(0)}>Reset</button>
    </main>
  );
}

export default App;
```

### Exercise 3

Vite shows an error on top of the page, with the file name and the line. When you fix the code and save, the message disappears by itself. Reading this message calmly is one of the most useful habits you can build.

## Remember from this lesson

- `npm create vite@latest` creates, `npm install` downloads, and `npm run dev` starts.
- Save a file, and the page updates.
- Leave the server running in its own terminal.
