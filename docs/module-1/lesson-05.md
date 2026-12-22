# Lesson 5: VS Code and extensions

Module 1, Chapter 2. The goal is to set up an editor that shows mistakes early and formats your code. This lesson also reviews Chapter 2.

## What is VS Code?

**Visual Studio Code** (VS Code) is a free code editor from Microsoft. It understands TypeScript and React without extra configuration, so it can suggest code and mark mistakes as you type.

It is not the same as **Visual Studio**, which is a larger program used mostly for C# and C++.

If you already use IntelliJ IDEA, note that its web support depends on your edition. This course uses VS Code, but the code is the same in any editor.

## Install it

1. Download it from [code.visualstudio.com](https://code.visualstudio.com), or run `winget install Microsoft.VisualStudioCode`.
2. Keep the option **Add to PATH** selected. It lets you type `code .` in a terminal to open the current folder.
3. Open your practice folder:

```powershell
cd C:\dev\practice
code .
```

The dot means "this folder". **Always open the whole project folder**, not a single file. Otherwise VS Code can't find the project's settings.

## The parts of the window

| Part | What it is for | Shortcut |
| --- | --- | --- |
| Explorer | The files in your project | `Ctrl+Shift+E` |
| Search | Search in all files | `Ctrl+Shift+F` |
| Problems | All errors and warnings | `Ctrl+Shift+M` |
| Terminal | Run commands without leaving VS Code | ``Ctrl+` `` |
| Command Palette | Find any command by name | `Ctrl+Shift+P` |

## Recommended extensions

Open the Extensions view with `Ctrl+Shift+X` and search for each name.

| Extension | ID | Why |
| --- | --- | --- |
| **Prettier** | `esbenp.prettier-vscode` | Formats your code the same way every time |
| **Error Lens** | `usernamehw.errorlens` | Shows an error message next to the line itself |
| **Oxc** | `oxc.oxc-vscode` | Shows problems found by Oxlint, the linter in new Vite React projects |
| **ESLint** | `dbaeumer.vscode-eslint` | Only for projects that use ESLint, as many existing ones do |

A **linter** is a tool that looks for suspicious code, such as a React hook used in the wrong place. TypeScript checks types, a linter checks habits, and Prettier only changes the layout.

Don't install large "React extension packs". They add many features you didn't choose, and problems become harder to explain.

## Format when you save

1. Press `Ctrl+Shift+P`.
2. Type `Open User Settings (JSON)` and press Enter.
3. Add these lines inside the braces:

```json
{
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "esbenp.prettier-vscode"
}
```

- `formatOnSave` formats the file every time you save it.
- `defaultFormatter` tells VS Code to use Prettier for this.

**Before saving:**

```ts
const user={name:"Anna",age:30}
```

**After saving:**

```ts
const user = { name: "Anna", age: 30 };
```

The meaning is the same, but you no longer spend time on spaces and semicolons.

## See TypeScript work

Create `check.ts` in your practice folder:

```ts
const price: number = 900;

console.log(price.toUpperCase());
```

A red line appears under `toUpperCase`. Hold the mouse over it to read the message:

```text
Property 'toUpperCase' does not exist on type 'number'.
```

`toUpperCase` changes text to capital letters, so a number doesn't have it.

## Shortcuts worth learning now

| Shortcut | Action |
| --- | --- |
| `Ctrl+P` | Open a file by name |
| `F12` | Go to where something is defined |
| `F2` | Rename something everywhere in the project |
| `Ctrl+Space` | Show suggestions |
| `Ctrl+.` | Show quick fixes, such as adding a missing import |
| `Alt+↑` / `Alt+↓` | Move a line up or down |
| `Ctrl+/` | Turn a line into a comment |

`F2` is much safer than search and replace, because it understands the code. It doesn't change unrelated words that happen to look the same.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| Opening one file instead of the folder | Use **File > Open Folder** |
| Red lines that make no sense after an install | Press `Ctrl+Shift+P` and run **Developer: Reload Window** |
| Two formatters fighting each other | Set one `defaultFormatter`, as shown above |

## Exercises

**Exercise 1.** What is the difference between TypeScript, a linter and Prettier?

**Exercise 2.** In `check.ts`, use `F2` to rename `price` to `total`. How many places change?

**Exercise 3.** Fix the error in `check.ts` so that it prints `900.00`.

## Solutions

### Exercise 1

TypeScript finds type mistakes. A linter finds suspicious code and bad habits. Prettier changes only the layout and never looks for bugs.

### Exercise 2

Two: the line that creates it and the line that uses it.

### Exercise 3

```ts
const total: number = 900;

console.log(total.toFixed(2));
```

Expected output:

```text
900.00
```

## Chapter 2 review

**Key takeaways**

- Node.js runs the tools, and the browser runs your app.
- npm downloads packages and runs scripts.
- Open the project folder in VS Code, and let it format your code when you save.

**Terminology**

| Term | Meaning |
| --- | --- |
| LTS | A version with long-term support |
| Package | Published code that you can download |
| Registry | The online store of npm packages |
| Linter | A tool that finds suspicious code |
| Formatter | A tool that fixes the layout of code |

**Knowledge assessment**

1. Does a visitor to your website need Node.js?
2. You installed Node.js, but the terminal says `'node' is not recognized`. What do you try first?
3. Which tool reports `amount="900"` when a number is needed?

::: details Show the answers
1. No. They only need a browser.
2. Close the terminal and open a new one.
3. TypeScript.
:::
