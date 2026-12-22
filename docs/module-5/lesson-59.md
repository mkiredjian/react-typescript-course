# Lesson 59: How React renders, and the rules of hooks

Module 5, Chapter 1. The goal is to understand the life of a component. Every hook in this module makes sense once you know this.

## What is a hook?

A **hook** is a function that connects your component to a feature of React. Its name starts with `use`.

| Hook | Gives your component |
| --- | --- |
| `useState` | A memory that updates the screen |
| `useReducer` | A memory with central rules |
| `useRef` | A memory that does **not** update the screen, or access to an HTML element |
| `useEffect` | A connection to something outside React |
| `useContext` | Data from far above in the tree |
| `useMemo`, `useCallback` | Saved results, for speed |
| `useId` | A unique id |

## Three steps: trigger, render, commit

Every update of the screen has three steps:

1. **Trigger.** The app starts, or a state changes.
2. **Render.** React calls your component functions to find out what the UI should look like. Nothing changes on the screen yet.
3. **Commit.** React changes the DOM where the result is different. Then the browser paints the page.

Think of a restaurant. The guest orders (trigger), the kitchen prepares the food (render), and the waiter brings it to the table (commit).

**"Render" does not mean "change the page".** React may render a component and find that nothing needs to change.

## When does a component render?

1. When its own **state** changes.
2. When its **parent** renders. By default, all children render too, even if their props are the same.
3. When a **context** that it uses changes (Lesson 65).

A changed prop is not a separate reason. Props change only because the parent rendered.

```tsx
// src/RenderDemo.tsx
import { useState } from "react";

function Clock() {
  return <p>Child rendered at {new Date().toLocaleTimeString()}</p>;
}

function RenderDemo() {
  const [count, setCount] = useState(0);

  return (
    <div>
      <button onClick={() => setCount(count + 1)}>Render the parent ({count})</button>
      <Clock />
    </div>
  );
}

export default RenderDemo;
```

<LiveDemo name="l59-1/RenderDemo" />

Click the button. `Clock` has no props and no state, but its time changes, because its parent rendered.

Reading the time during a render breaks the purity rule from Lesson 45. We do it here only to make the renders visible.

Extra renders are usually **not a problem**. They are fast. Lessons 67 and 68 show what to do when they aren't.

## The life of a component

| Phase | What happens | Everyday comparison |
| --- | --- | --- |
| **Mount** | The component appears for the first time. State gets its initial value. | You move into a house |
| **Update** | It renders again with new state or props. State is kept. | You change the furniture |
| **Unmount** | It is removed. Its state is lost. | You move out |

In old class components, there was a method for each phase: `componentDidMount`, `componentDidUpdate` and `componentWillUnmount`. With hooks, one tool covers all three: `useEffect`, the topic of the next lesson.

## The rules of hooks

**Rule 1: call hooks only at the top level.** Not inside conditions, loops, event handlers or after an early `return`.

```tsx
function Profile({ isLoggedIn }: { isLoggedIn: boolean }) {
  if (!isLoggedIn) return null;
  const [name, setName] = useState(""); // Wrong: after a return
}
```

**Rule 2: call hooks only in components or in other hooks.** Not in normal functions.

### Why rule 1 exists

React doesn't know the names of your variables. It stores the values in a **list**, in the order of the calls:

| Call | First render | Second render |
| --- | --- | --- |
| 1st `useState` | `name` | `name` |
| 2nd `useState` | `age` | `age` |

If a condition skips the first call in the second render, the call for `age` becomes number 1, and it receives the value of `name`. Everything gets mixed up.

**The solution** is to move the condition inside, or to make a separate component:

```tsx
function Profile({ isLoggedIn }: { isLoggedIn: boolean }) {
  const [name, setName] = useState("");
  if (!isLoggedIn) return null;
  // ...
}
```

The linter in your project reports broken rules (`npm run lint`).

There is one newer exception. The function `use`, introduced in React 19, may be called inside conditions. You will see it in Lesson 65.

## A short review of `useState`

You know this hook from Module 4. Here are the answers to the questions that we ask about every hook:

| Question | Answer |
| --- | --- |
| **Which problem does it solve?** | Local variables are lost after each render, and React doesn't notice when they change |
| **When do you use it?** | For data that changes and is visible on the screen |
| **How does it work?** | React keeps the value outside your function. The setter plans a new render with the new value. |
| **TypeScript** | Inferred from the initial value, or `useState<User \| null>(null)` |
| **Common mistakes** | Mutation, expecting the new value immediately, storing calculated values |
| **Alternatives** | `useReducer` for complex logic, `useRef` for invisible values, a normal calculation for derived data |

You have already built more than three examples with it: a counter, product options, a cart and a to-do app.

## StrictMode: why everything happens twice

In development, `StrictMode` (Lesson 7) does two extra things:

- It **renders** each component twice, to find components that aren't pure.
- When a component appears, it runs each effect, cleans it up and runs it again, to find missing cleanups.

Neither happens in the production build. If the double run causes a bug in your app, the bug is in your code, and `StrictMode` has done you a favor. Don't remove it.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| "My component renders too often" as the first worry | Measure first. Most renders cost almost nothing. |
| A hook after an early `return` | Move all hooks to the top |
| Removing `StrictMode` because of double logs | Keep it. Only development is affected. |

## Exercises

**Exercise 1.** `App` contains `Header` and `Cart`. The state of `Cart` changes. Which components render?

**Exercise 2.** The state of `App` changes. Which components render now?

**Exercise 3.** Find the broken rule:

```tsx
function TaskList({ tasks }: { tasks: string[] }) {
  return tasks.map((task) => {
    const [isDone, setIsDone] = useState(false);
    return <p key={task}>{task}</p>;
  });
}
```

## Solutions

**Exercise 1.** Only `Cart` and its children.

**Exercise 2.** `App`, `Header`, `Cart` and all their children.

**Exercise 3.** `useState` is called inside a loop (the callback of `map`). If the list gets longer, the number of hook calls changes. Create a component `TaskItem` with its own state, and render one for each task.
