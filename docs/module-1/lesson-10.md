# Lesson 10: Debugging

Module 1, Chapter 4. The goal is to find bugs step by step instead of guessing. This lesson also reviews Chapter 4 and completes Module 1.

## What is debugging?

**Debugging** means finding out why a program doesn't do what you expect. Good developers don't guess. They follow a method:

1. **Reproduce it.** Find the exact steps that show the problem every time.
2. **Read the message.** Which file? Which line? What does it really say?
3. **Say what you expected**, and what happened instead.
4. **Look at the real values** at that moment.
5. **Change one thing**, and test again.

## Three kinds of errors

| Kind | Where you see it | Example |
| --- | --- | --- |
| **Type error** | Editor and build | Text used as a number |
| **Runtime error** | Browser console, while the app runs | `Cannot read properties of undefined` |
| **Logic error** | Nowhere. There is no message. | The total is wrong |

Logic errors are the hardest, because only you know what the correct result is.

## A bug to find

Replace the content of `src/App.tsx`:

```tsx
// src/App.tsx
type Item = {
  name: string;
  price: number;
  quantity: number;
};

const items: Item[] = [
  { name: "Mouse", price: 20, quantity: 2 },
  { name: "Keyboard", price: 50, quantity: 1 },
];

function getTotal(cart: Item[]): number {
  let total = 0;
  for (const item of cart) {
    total = total + item.price;
  }
  return total;
}

function App() {
  return <h1>Total: ${getTotal(items)}</h1>;
}

export default App;
```

**What the code does:** `Item[]` means "a list of items". `getTotal` goes through the list, adds each price to `total` and returns the result.

**Expected:** 2 × 20 + 1 × 50 = `$90`.

**Actual result:** `$70`.

There is no error message, because all the types are correct. This is a logic error.

## Tool 1: `console.log`

Print the values inside the loop:

```tsx
for (const item of cart) {
  total = total + item.price;
  console.log({ name: item.name, total });
}
```

Press `F12` in the browser and open the **Console** tab:

```text
{name: 'Mouse', total: 20}
{name: 'Keyboard', total: 70}
```

After the mouse, the total should be 40, but it is 20. The quantity is missing.

**A useful trick:** the braces in `console.log({ total })` print the name together with the value.

Other helpful commands are `console.table(items)`, which shows a list as a table, and `console.error("...")`, which prints in red.

## Tool 2: breakpoints

A **breakpoint** pauses the program on a line, so you can look at every value.

1. Press `F12` and open the **Sources** tab.
2. Press `Ctrl+P`, type `App.tsx` and press Enter.
3. Click the line number of `total = total + item.price`.
4. Refresh the page. The program stops there.
5. Move the mouse over `item` to see its values.

| Button | Shortcut | What it does |
| --- | --- | --- |
| Resume | `F8` | Continue to the next breakpoint |
| Step over | `F10` | Run this line and stop at the next one |
| Step into | `F11` | Go inside the function that this line calls |

You see your original TypeScript code, not the converted JavaScript, because Vite creates **source maps**. A source map connects the generated code to the original.

You can also write `debugger;` in your code. The browser pauses there when the developer tools are open. Remember to remove it.

## Tool 3: debug inside VS Code

Create the file `.vscode/launch.json`:

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Debug React app",
      "type": "msedge",
      "request": "launch",
      "url": "http://localhost:5173",
      "webRoot": "${workspaceFolder}/src"
    }
  ]
}
```

1. Start the server with `npm run dev`.
2. Click to the left of a line number in VS Code to add a red breakpoint.
3. Press `F5`.

Use `"chrome"` instead of `"msedge"` if you prefer Chrome.

## Tool 4: React Developer Tools

Install the **React Developer Tools** extension for Chrome or Edge. It adds new tabs to the developer tools:

- **Components** shows your component tree. Select a component to see its props and state.
- **Profiler** shows how long components take to render. We use it in Module 6.

## The fix

```tsx
total = total + item.price * item.quantity;
```

The page now shows `Total: $90`. Remove the `console.log`, and you are finished.

## How to read a runtime error

```text
Uncaught TypeError: Cannot read properties of undefined (reading 'name')
    at UserCard (UserCard.tsx:8:21)
    at App (App.tsx:14:7)
```

- **What happened:** the code tried to read `.name`, but the object in front of it was `undefined`.
- **Where:** `UserCard.tsx`, line 8, column 21.
- **How we got there:** the lines below are the **stack trace**, much like in Java. Start at the first line that is your own file.

## Common mistakes

| Mistake | Better |
| --- | --- |
| Changing many things at once | Change one thing, then test |
| Reading only "Error" and searching online | Read the full message and find the line first |
| Looking for the bug where the error appears | The wrong value was often created earlier. Follow it back. |
| Being surprised by double output | `StrictMode` renders twice in development |

## Exercises

**Exercise 1.** Which kind of error is each one?

- a) The page shows 15% tax, but it should be 10%.
- b) The editor marks `user.nmae` in red.
- c) The page becomes blank, and the console shows a red message.

**Exercise 2 (practice).** Put the bug back. Find it again with a breakpoint, without using `console.log`.

**Exercise 3.** This function should return the most expensive price, but it returns 0 for `[-5, -2]`. Why? Fix it.

```ts
function getHighest(prices: number[]): number {
  let highest = 0;
  for (const price of prices) {
    if (price > highest) {
      highest = price;
    }
  }
  return highest;
}
```

## Solutions

### Exercise 1

a) Logic error. b) Type error. c) Runtime error.

### Exercise 2

Stop inside the loop and look at `item`. You see `quantity: 2`, but the paused line never uses it.

### Exercise 3

The search starts at 0, and no negative number is larger than 0. Start with the lowest possible value instead:

```ts
function getHighest(prices: number[]): number {
  let highest = -Infinity;
  for (const price of prices) {
    if (price > highest) {
      highest = price;
    }
  }
  return highest;
}

console.log(getHighest([-5, -2]));
console.log(getHighest([20, 50]));
```

Expected output:

```text
-2
50
```

An empty list now returns `-Infinity`. In a real app, you would decide separately what to show in that case.

## Chapter 4 review

**Key takeaways**

- Development is for you, and production is for your users.
- The build checks types and creates the `dist` folder.
- Debug with a method: reproduce, read, compare, look at the values, change one thing.

**Terminology**

| Term | Meaning |
| --- | --- |
| Build | Creating the final files |
| Bundling | Joining many files into a few |
| Minifying | Making code smaller |
| Hash | A code in the file name that changes with the content |
| Breakpoint | A place where the program pauses |
| Source map | Connects generated code to your original code |
| Stack trace | The list of calls that led to an error |

**Knowledge assessment**

1. Which folder do you put online?
2. Your build fails with `src/Cart.tsx(12,5)`. Where do you look?
3. The app gives a wrong number, but no error. Which tools help you?
4. Why can't TypeScript find every bug?

::: details Show the answers
1. `dist`.
2. In `src/Cart.tsx`, line 12, column 5.
3. `console.log` or a breakpoint, to compare the real values with what you expect.
4. It checks types, not intentions. Wrong logic can have perfectly correct types.
:::

## Module 1 is complete

You can now create a project, run it, build it and debug it. Module 2 teaches the JavaScript that every React component depends on.
