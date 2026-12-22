# Lesson 1: What React is and why it is used

Module 1, Chapter 1. The goal is to understand the problem React solves. You don’t need to install anything yet.

## What is React?

**React is a JavaScript library for building user interfaces.**

- **User interface (UI):** what the user sees and interacts with, such as buttons, forms and tables.
- **Library:** ready-made code that you call from your own code.

React focuses on the UI. It does not include a database, a server or a standard router. Other libraries do those jobs.

## The problem: keeping the screen correct

When a browser loads HTML, it builds a tree of objects in memory called the **DOM** (Document Object Model). JavaScript changes the page by changing the DOM.

An application also has **state**: data that can change over time, such as the number of items in a cart. The hard part is keeping the DOM matched to the state.

### Example without React

Save this as `cart.html` and double-click it to open it in your browser:

```html
<!DOCTYPE html>
<html lang="en">
  <body>
    <h1 id="title">Cart (0)</h1>
    <button id="add">Add to cart</button>
    <p id="message">You have 0 items.</p>

    <script>
      let count = 0;

      const title = document.getElementById("title");
      const button = document.getElementById("add");
      const message = document.getElementById("message");

      button.addEventListener("click", () => {
        count = count + 1;
        title.textContent = `Cart (${count})`;
        message.textContent = `You have ${count} items.`;
      });
    </script>
  </body>
</html>
```

What each part does:

| Code | Meaning |
| --- | --- |
| `id="title"` | Gives the element a name so that JavaScript can find it |
| `let count = 0` | Creates the state: a variable that can change |
| `document.getElementById("title")` | Finds an element in the DOM |
| `addEventListener("click", ...)` | Runs a function on every click |
| `() => { ... }` | An arrow function, similar to a Java lambda |
| `count = count + 1` | Changes the state |
| `title.textContent = ...` | Changes the text on the screen |
| `Cart (${count})` inside backticks | Text with a value inserted into it |

Expected output after two clicks:

```text
Cart (2)
[Add to cart]
You have 2 items.
```

It works, but **every place on the screen is updated by hand**. If you delete the `message.textContent` line, the title says 2 while the message still says 0. There is no error message; the screen is just wrong.

Now imagine 10 actions that each affect 8 places on the screen. That is up to 80 updates to remember.

## React’s solution

With React, you describe **what the screen should look like for the current state**, and React updates the DOM. In short, `UI = f(state)`: the UI is the result of a function that receives the state.

| Style | You write | Taxi comparison |
| --- | --- | --- |
| **Imperative** (without React) | Every step: find this, change that | “Turn left, then right, then stop” |
| **Declarative** (React) | The result you want | “Take me to the airport” |

### The same example with React

You can try this before installing anything. Open [vite.new/react-ts](https://vite.new/react-ts), an online editor, and replace everything in `src/App.tsx` with this code:

```tsx
import { useState } from "react";

function App() {
  const [count, setCount] = useState(0);

  return (
    <div>
      <h1>Cart ({count})</h1>
      <button onClick={() => setCount(count + 1)}>Add to cart</button>
      <p>You have {count} items.</p>
    </div>
  );
}

export default App;
```

Line by line:

1. `import { useState } from "react"` brings in a function from the React library.
2. `function App()` defines a **component**: a function that returns a piece of UI.
3. `useState(0)` asks React to remember a value that starts at `0`. It gives back `count`, the current value, and `setCount`, the function that changes it.
4. `return ( ... )` describes the UI. This HTML-like syntax is called **JSX**. In TypeScript, files that contain it end in `.tsx`.
5. `{count}` inserts a JavaScript value into the JSX.
6. `onClick={() => setCount(count + 1)}` asks React to change the state on each click.
7. `export default App` lets other files use this component.

The output is the same as before. However, **no line here finds or changes a DOM element.** `count` is used in two places, and both stay correct.

You only need the general idea for now. Module 4 teaches components, JSX and `useState` from the beginning.

## How does it work?

1. The user clicks the button.
2. `setCount(1)` gives React the new state.
3. React calls `App()` again. This is called a **render**.
4. `App` returns a new description of the UI.
5. React compares it with the previous description.
6. React changes only the DOM parts that differ.

The UI descriptions are plain JavaScript objects, often called the **virtual DOM**. Comparing them is called **reconciliation**. In this example, React updates the two numbers and doesn’t rebuild the button.

## Why do developers use React?

| Benefit | What it means |
| --- | --- |
| **Predictable UI** | The same state and inputs should give the same screen |
| **Reusable components** | Write a `ProductCard` once and use it 100 times |
| **Easier maintenance** | Each part of the UI lives in its own small component |
| **Large ecosystem** | Mature libraries for routing, forms, data and testing |

A page is a tree of components:

```text
App
├── Header
│   └── CartIcon
├── ProductList
│   ├── ProductCard
│   └── ProductCard
└── Footer
```

### When you may not need React

A mostly static page, such as a simple company site, can use plain HTML and CSS. React becomes valuable when the screen has a lot of changing state, as in dashboards, shops and admin panels.

### React and its alternatives

| Tool | Main difference |
| --- | --- |
| **Plain JavaScript** | No library to learn or download, but you update the DOM yourself |
| **Angular** | A full framework with routing, forms and HTTP included |
| **Vue** | Also component-based, and usually uses HTML-like templates |
| **React** | A smaller core, so you choose the other libraries |

## Common misunderstandings

| Misunderstanding | Correct idea |
| --- | --- |
| “React replaces JavaScript.” | React **is** JavaScript, so you need the language first. |
| “React replaces my Java backend.” | React usually runs in the browser and calls your backend through an API. |
| “React is always faster than direct DOM changes.” | Careful manual updates can be faster. React’s main benefit is code that is easier to keep correct. |
| “I can write `count = count + 1` in React.” | React won’t know that the value changed. Use `setCount`. |

## Remember from this lesson

- State is data that changes, and the UI must always match it.
- Without React, you update the DOM yourself. With React, you describe the UI for each state.
- A component is a function that returns UI.
- Changing state with its setter, such as `setCount`, makes React render again.

## Exercises

**Exercise 1.** Label each instruction imperative or declarative:

- a) “Find the error box, set its text, then make it visible.”
- b) “If there is an error, the screen shows an error box.”
- c) `SELECT name FROM users WHERE active = 1`

**Exercise 2.** Identify the state on a login page with an email field, a password field, a “Show password” checkbox, a logo and an error message.

**Exercise 3.** Draw a component tree for a page with a menu, a search box and a list of articles. Each article has a title and a “Like” button.

**Exercise 4 (coding).** Add an “Empty cart” button to **both** versions. Also show “Your cart is empty” when the count is 0 and “Ready to check out” otherwise. Notice how many places you must change in each version.

Hint for the React version: `{count === 0 ? "text A" : "text B"}` chooses between two texts.

## Solutions

### Exercise 1

- a) **Imperative:** it lists the steps.
- b) **Declarative:** it describes the result for a given state.
- c) **Declarative:** you describe the data you want, and the database decides how to find it. React applies a similar idea to the UI.

### Exercise 2

The state is the email text, the password text, whether the checkbox is selected, and the current error. The logo never changes, so it is not state.

### Exercise 3

One good answer:

```text
App
├── Menu
├── SearchBox
└── ArticleList
    ├── ArticleCard
    │   └── LikeButton
    └── ArticleCard
        └── LikeButton
```

`ArticleCard` is written once and reused for every article.

### Exercise 4: React version

```tsx
import { useState } from "react";

function App() {
  const [count, setCount] = useState(0);

  return (
    <div>
      <h1>Cart ({count})</h1>
      <button onClick={() => setCount(count + 1)}>Add to cart</button>
      <button onClick={() => setCount(0)}>Empty cart</button>
      <p>You have {count} items.</p>
      <p>{count === 0 ? "Your cart is empty" : "Ready to check out"}</p>
    </div>
  );
}

export default App;
```

Two lines are new, and none of the existing ones changed. The new button only changes the state.

### Exercise 4: plain JavaScript version

Add these elements below the existing paragraph:

```html
<button id="empty">Empty cart</button>
<p id="status">Your cart is empty</p>
```

Then replace the whole `<script>` content:

```js
let count = 0;

const title = document.getElementById("title");
const addButton = document.getElementById("add");
const emptyButton = document.getElementById("empty");
const message = document.getElementById("message");
const statusText = document.getElementById("status");

function updateScreen() {
  title.textContent = `Cart (${count})`;
  message.textContent = `You have ${count} items.`;
  statusText.textContent =
    count === 0 ? "Your cart is empty" : "Ready to check out";
}

addButton.addEventListener("click", () => {
  count = count + 1;
  updateScreen();
});

emptyButton.addEventListener("click", () => {
  count = 0;
  updateScreen();
});
```

The updates moved into `updateScreen()` so that both buttons can share them. This is already close to React’s idea of one function that turns state into UI. The difference is that you must still find each element, write each update and remember to call the function.
