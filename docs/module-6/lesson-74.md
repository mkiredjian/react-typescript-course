# Lesson 74: Higher-order components and render props

Module 6, Chapter 1. The goal is to understand two older patterns that you will meet in existing projects, and to know what replaces them. This lesson also reviews Chapter 1.

## Why learn old patterns?

Before hooks arrived in 2019, there was no simple way to share logic between components. Developers used two patterns instead. New code rarely needs them, but many projects and libraries still contain them.

## Higher-order components (HOC)

A **higher-order component** is a function that receives a component and returns a new one with extra abilities. You already know one: `memo` (Lesson 68).

Think of gift wrapping. The present inside stays the same, but the shop adds something around it.

```tsx
// src/withLoading.tsx
import type { ComponentType } from "react";

type WithLoadingProps = { isLoading: boolean };

export function withLoading<P extends object>(Component: ComponentType<P>) {
  function WithLoading({ isLoading, ...props }: P & WithLoadingProps) {
    if (isLoading) return <p>Loading...</p>;
    return <Component {...(props as unknown as P)} />;
  }

  WithLoading.displayName = `withLoading(${Component.displayName ?? Component.name})`;
  return WithLoading;
}
```

```tsx
// src/HocDemo.tsx
import { useState } from "react";
import { withLoading } from "./withLoading";

function UserCard({ name }: { name: string }) {
  return <p className="card">👤 {name}</p>;
}

const UserCardWithLoading = withLoading(UserCard);

function HocDemo() {
  const [isLoading, setIsLoading] = useState(false);

  return (
    <div>
      <button onClick={() => setIsLoading(!isLoading)}>
        {isLoading ? "Finish loading" : "Start loading"}
      </button>
      <UserCardWithLoading name="Anna" isLoading={isLoading} />
    </div>
  );
}

export default HocDemo;
```

<LiveDemo name="l74-1/HocDemo" />

**Line by line:**

1. `ComponentType<P>` is the type of a component with the props `P`.
2. The new component accepts the original props **and** `isLoading`.
3. It takes out `isLoading` and passes everything else on.
4. `props as unknown as P` is necessary, because TypeScript can't prove that "everything except `isLoading`" is exactly `P`. It is a known weakness of this pattern.
5. `displayName` gives the component a readable name in React Developer Tools.
6. By convention, the names of such functions start with `with`.

**Always create the new component outside of other components.** If you call `withLoading(UserCard)` during a render, React sees a new component each time and throws the state away.

### The problems with HOCs

```tsx
export default withAuth(withTheme(withRouter(withLoading(Profile))));
```

- You can't see where a prop comes from.
- Two HOCs may use the same prop name.
- The types are complicated.

## Render props

Here a component receives a **function** that says what to show. The component delivers the data, and the caller decides about the UI:

```tsx
// src/RenderPropDemo.tsx
import { useState } from "react";
import type { ReactNode } from "react";

type Position = { x: number; y: number };

type MouseTrackerProps = {
  children: (position: Position) => ReactNode;
};

function MouseTracker({ children }: MouseTrackerProps) {
  const [position, setPosition] = useState<Position>({ x: 0, y: 0 });

  return (
    <div
      className="card"
      style={{ height: 100 }}
      onPointerMove={(event) => {
        const box = event.currentTarget.getBoundingClientRect();
        setPosition({
          x: Math.round(event.clientX - box.left),
          y: Math.round(event.clientY - box.top),
        });
      }}
    >
      {children(position)}
    </div>
  );
}

function RenderPropDemo() {
  return (
    <MouseTracker>
      {(position) => (
        <p>
          The pointer is at {position.x}, {position.y}
        </p>
      )}
    </MouseTracker>
  );
}

export default RenderPropDemo;
```

<LiveDemo name="l74-2/RenderPropDemo" />

`children` is a function here, not JSX.

This pattern is still useful in one situation: a component controls **where** something appears, and the caller controls **how it looks**. You used it in the generic `List` with `renderItem` (Lesson 40).

## The modern way: hooks

| | HOC | Render prop | Custom hook |
| --- | --- | --- | --- |
| Shares logic | Yes | Yes | Yes |
| Can you see where data comes from? | No | Yes | **Yes** |
| Types | Difficult | Good | **Easy** |
| Extra components in the tree | Yes | Yes | **No** |
| Using several together | Nested wrappers | Nested functions | **One line each** |

**Original:** `export default withWindowSize(withAuth(Header));`

**Improved:**

```tsx
function Header() {
  const width = useWindowWidth();
  const { user } = useAuth();
  // ...
}
```

**The difference:** you see in the component itself which data it uses, and where it comes from.

## Which pattern should you choose?

| You want to... | Choose |
| --- | --- |
| Share logic | A custom hook |
| Put something around any content | `children` |
| Let the caller design each item | A render prop, such as `renderItem` |
| Build parts that share a state | Compound components |
| Change how React treats a component | A HOC: `memo`, `lazy` |

## Common mistakes

| Mistake | Fix |
| --- | --- |
| Writing a HOC for new logic | Write a hook |
| Calling a HOC inside a component | Call it once, at the top level of the file |
| Rewriting all old HOCs at once | They work. Replace them when you change the component anyway. |

## Exercises

**Exercise 1.** Which pattern is it: `memo(Row)`, `<List renderItem={...} />`, `useCart()`, `<Tabs><Tab /></Tabs>`?

**Exercise 2 (coding).** Turn `MouseTracker` into a hook `usePointerPosition` that follows the pointer in the whole window.

## Solutions

**Exercise 1.** A higher-order component, a render prop, a custom hook and compound components.

**Exercise 2**

```tsx
// src/PointerDemo.tsx
import { useEffect, useState } from "react";

function usePointerPosition() {
  const [position, setPosition] = useState({ x: 0, y: 0 });

  useEffect(() => {
    function handleMove(event: PointerEvent) {
      setPosition({ x: Math.round(event.clientX), y: Math.round(event.clientY) });
    }
    window.addEventListener("pointermove", handleMove);
    return () => window.removeEventListener("pointermove", handleMove);
  }, []);

  return position;
}

function PointerDemo() {
  const { x, y } = usePointerPosition();
  return (
    <p>
      Pointer in the window: {x}, {y}
    </p>
  );
}

export default PointerDemo;
```

<LiveDemo name="l74-3/PointerDemo" />

`PointerEvent` is the browser's own type here, not the one from React, because we use `addEventListener`.

## Chapter 1 review

**Key takeaways**

- Divide by responsibility. Separate data from appearance when a component grows.
- Compound components share a hidden state through a context.
- HOCs and render props are older ways to share logic. Hooks replace most of them.

**Terminology**

| Term | Meaning |
| --- | --- |
| Presentation component | Shows data that it receives |
| Container | Gets data and passes it on |
| Compound components | Parts that work together through a context |
| Higher-order component | A function that wraps a component |
| Render prop | A prop that is a function returning UI |

**Knowledge assessment**

1. What usually replaces a container component today?
2. How does `Tab` know which tab is active?
3. Why should you not call a HOC during a render?

::: details Show the answers
1. A custom hook.
2. From the context that `Tabs` provides.
3. It creates a new component each time, so React removes the old one with its state.
:::
