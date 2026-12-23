# Lesson 144: Finding bugs in React apps

Module 12, Chapter 4. The goal is to find a bug quickly with the right tool, instead of adding `console.log` everywhere.

Lesson 10 showed the basics: reproduce, read, compare, change one thing. Now you have a real app with state, effects and a server. So the first question is new: **where is the bug?**

## First, divide the app

Data goes through an app on this way. Look at the middle first, then you know in which half the bug is:

```text
Server ──► Network ──► Query / state ──► Props ──► Screen
           │           │                 │         │
           Network     React DevTools    React     Elements
           tab         "Components"      DevTools  tab
```

**Example:** the page shows "€0.00" for a ticket.

1. **Network tab:** does the server send `ticketPrice: 4500`? If not, it isn't a problem of React. Finished in 20 seconds.
2. **Components tab:** does the component receive `ticketPrice: 4500` as a prop? If not, the bug is in a parent.
3. If yes, the bug is in this component, or in `formatMoney`.

With three looks, you have found the right file. In a team, step 1 also answers the question "frontend or backend?".

## React Developer Tools

Install the extension **React Developer Tools** in Chrome or Edge. In the tools (`F12`), you get two new tabs.

### Components

| What you can do | Use |
| --- | --- |
| Arrow symbol, then click on the page | Finds the component for an element |
| Right side: **props** and **hooks** | The real values at this moment |
| Change a value there | "What if `available` were 0?" You see it immediately |
| **rendered by** | Which parent created it |
| Symbol `< >` | Opens the source code |
| Search field | Finds a component by its name |

In the list of hooks, a state is only called `State`. Its place is the order in your code. A custom hook appears with its own name. This is one more reason to write custom hooks.

A nice trick: select a component, and type **`$r`** in the console. It is the selected component, with `$r.props`.

### Profiler

"The app is slow when I type." Press record, type, stop. You see which components were rendered and how long they took. In the settings, turn on **"Record why each component rendered while profiling"**. Then you read, for example, "Props changed: (onSelect)". Lesson 79 shows how to repair it.

## Browser tools for professionals

### Breakpoints that stop only sometimes

A normal breakpoint in a list with 500 lines stops 500 times. In the **Sources** tab, right-click the line number:

| Kind | Use |
| --- | --- |
| **Conditional breakpoint** | `item.id === "42"`: stops only for this one |
| **Logpoint** | `"price", item.price`: writes to the console without stopping, and without changing your code |

There is more on the right side of the Sources tab:

- **Pause on uncaught exceptions:** stops exactly where the error happens, with all variables.
- **XHR/fetch Breakpoints:** enter `/api/orders`, and the program stops when it sends this request. The **call stack** then shows who did it. The best answer to "Why is this request sent twice?".

### Network

| Function | Use |
| --- | --- |
| **Slow 4G** (throttling) | Do you see "Loading..."? Can one click twice? |
| **Offline** | Is there a useful message? |
| Right-click, **Block request URL** | How does the page look without this request? |
| Right-click, **Copy as fetch** | Repeat the request in the console |
| **Preserve log** | Keeps the list after a reload, for example at a login |
| Column **Initiator** | Which line of code sent it |

Red lines are errors, but look at the answer too. A server can send status 200 with an error message inside.

### Console

| Command | Effect |
| --- | --- |
| `console.table(list)` | A list as a table |
| `console.trace()` | Who called this function? |
| `$0` | The element that is selected in the Elements tab |
| `copy(value)` | Puts a value into the clipboard, for example as test data |

**A trap:** the console shows objects *live*. If you print an object and change it later, you may see the new content at the old place. Use `console.log(structuredClone(object))` for a picture of this moment.

## "Why does this effect run again?"

This is the most frequent React question that DevTools don't answer directly. A small hook compares the values with the last render:

```ts
// src/useWhyChanged.ts
import { useEffect, useRef } from "react";

export function useWhyChanged(
  name: string,
  values: Record<string, unknown>,
  report: (text: string) => void = console.log,
) {
  const previousRef = useRef<Record<string, unknown> | null>(null);

  useEffect(() => {
    const previous = previousRef.current;
    previousRef.current = values;
    if (!previous) return;

    const changes = Object.keys(values).filter((key) => !Object.is(previous[key], values[key]));
    for (const key of changes) {
      const isSameContent = JSON.stringify(previous[key]) === JSON.stringify(values[key]);
      report(`${name}: "${key}" is ${isSameContent ? "a new object, same content" : "different"}`);
    }
    if (changes.length === 0) report(`${name}: rendered, but nothing changed`);
  });
}
```

```tsx
// src/WhyDemo.tsx
import { useRef, useState } from "react";
import { useWhyChanged } from "./useWhyChanged";

const fixedOptions = { sort: "price" };

function WhyDemo() {
  const [text, setText] = useState("jazz");
  const [renders, setRenders] = useState(1);
  const [isFixed, setIsFixed] = useState(false);
  const logRef = useRef<HTMLPreElement>(null);

  const options = isFixed ? fixedOptions : { sort: "price" };

  // Writes directly into the page, so that the log doesn't cause a new render
  useWhyChanged("Search", { text, options }, (line) => {
    if (logRef.current) logRef.current.textContent = `${line}\n${logRef.current.textContent}`;
  });

  return (
    <>
      <label>
        Search: <input value={text} onChange={(event) => setText(event.target.value)} />
      </label>
      <p>
        <button onClick={() => setRenders(renders + 1)}>Render again ({renders})</button>
      </p>
      <label>
        <input
          type="checkbox"
          checked={isFixed}
          onChange={(event) => setIsFixed(event.target.checked)}
        />{" "}
        Create "options" outside the component
      </label>
      <pre ref={logRef} aria-label="Log" style={{ maxHeight: 160, overflow: "auto" }} />
    </>
  );
}

export default WhyDemo;
```

<LiveDemo name="l144-1/WhyDemo" />

Click "Render again". `options` is **a new object with the same content** in each render. An effect with `[text, options]` would run every time, and perhaps send a request. Then check the box and click again: nothing changed.

You need this hook only while you search. Remove it afterwards.

## Which symptom, which cause?

| Symptom | Look at |
| --- | --- |
| The screen doesn't change after `setState` | Was the old object changed (mutation) instead of copied? |
| The value is "one step behind" | It is read directly after `setState`. The new value exists only in the next render |
| A timer always sees the old value | Stale closure: use `setCount((c) => c + 1)` |
| Endless requests | An effect changes its own dependency, or it is a new object each time |
| Text jumps to another line of the list | `key={index}` |
| An input loses the focus after each letter | A component is defined inside another component |
| The wrong result appears after fast typing | Race condition (Lesson 61) |
| Everything happens twice, but only in development | `StrictMode`. If this causes a problem, a cleanup is missing |
| Works in development, but not online | Environment variables, addresses, capital letters in file names |
| `Hydration failed` | Only with server rendering, for example Next.js |

The last but one row is typical for Windows: `import Button from "./button"` works on your computer, although the file is called `Button.tsx`. On a Linux server, it isn't found.

## When did it still work?

"Last week it was all right!" Then don't search in the code, but in the history. **`git bisect`** tries out versions, and always cuts the rest in half:

```powershell
git bisect start
git bisect bad                 # the current version is broken
git bisect good v1.4.0         # this one worked
# Git now switches to a version in the middle. Test it, and answer:
git bisect good                # or: git bisect bad
# ... after a few rounds, Git names the guilty commit
git bisect reset
```

100 commits need only 7 rounds. With a test, it works alone: `git bisect run npx vitest run price`.

## Debugging a test

| Tool | Use |
| --- | --- |
| `screen.debug()` | Prints the page |
| `it.only` | Runs only this test |
| `npx vitest --ui` | Tests in the browser (`npm install --save-dev @vitest/ui`) |
| VS Code extension **Vitest** | Start a test next to the line, also with breakpoints |
| `npx playwright test --ui` | Every step with a picture |

## If you are stuck

1. **Explain it aloud**, line by line, to a colleague or to a rubber duck. This is not a joke. It works because you notice what you only assumed.
2. **Make it smaller.** Copy the component into an empty project and remove parts until the bug is gone. The last removed part is guilty.
3. **Question what is "certain".** Is the file saved? Is it the right page? Does your change appear at all? Write "XXX" into the text to be sure.
4. **Take a break.** After an hour without a new idea, ten minutes outside help more.

## Exercises

**Exercise 1.** Which tool do you use first?

- a) After a click on "Buy", nothing happens.
- b) `/api/events` is requested four times.
- c) Only the concert with the id 17 shows a wrong price.
- d) It works on your computer, but not at the customer with a slow connection.

**Exercise 2.** The counter shows 1 and then stops. Explain the bug, and repair it.

```tsx
const [count, setCount] = useState(0);

useEffect(() => {
  const timer = setInterval(() => setCount(count + 1), 1000);
  return () => clearInterval(timer);
}, []);
```

**Exercise 3 (practice).** Open the ticket shop from Lesson 138 in your own project. Change `available` to 0 in the React DevTools, without touching the code. What do you see?

## Solutions

**Exercise 1.** a) Console (an error?), then Network (a request?). b) Network with the column "Initiator", or an XHR breakpoint. c) A conditional breakpoint: `event.id === "17"`. d) Network with "Slow 4G".

**Exercise 2.** The effect runs only once, so its `count` is always 0. Each second it sets 0 + 1. Use the function form: `setCount((current) => current + 1)`. The rule `react/exhaustive-deps` would have shown it.

**Exercise 3.** The picker disappears, and "Sold out" is shown. After a reload, everything is as before. The tools change only the memory.
