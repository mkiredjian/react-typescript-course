# Lesson 76: Error boundaries

Module 6, Chapter 2. The goal is to make sure that one broken component doesn't destroy the whole page.

## What problem do they solve?

If a component throws an error while rendering, React removes **the whole app** from the page. The user sees a blank white page, because of one mistake in a small widget.

An **error boundary** is a component that catches errors from the components below it and shows something else instead. It is like a fire door: the fire stays in one room.

```text
App
├── Header            still works
├── ErrorBoundary
│   └── Chart  💥     replaced by "Something went wrong"
└── ProductList       still works
```

## The basic form

Error boundaries are the **only** reason to write a class component today. There is no hook for them.

```tsx
// src/ErrorBoundary.tsx
import { Component } from "react";
import type { ErrorInfo, ReactNode } from "react";

type Props = { fallback: ReactNode; children: ReactNode };
type State = { hasError: boolean };

class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Caught by the boundary:", error.message, info.componentStack);
  }

  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

export default ErrorBoundary;
```

```tsx
// src/BoundaryDemo.tsx
import { useState } from "react";
import ErrorBoundary from "./ErrorBoundary";

function Chart({ isBroken }: { isBroken: boolean }) {
  if (isBroken) throw new Error("The chart has no data");
  return <p>📊 Sales are growing</p>;
}

function BoundaryDemo() {
  const [isBroken, setIsBroken] = useState(false);

  return (
    <div>
      <p>The header still works.</p>
      <ErrorBoundary fallback={<p role="alert">The chart can't be shown.</p>}>
        <Chart isBroken={isBroken} />
      </ErrorBoundary>
      <button onClick={() => setIsBroken(true)}>Break the chart</button>
    </div>
  );
}

export default BoundaryDemo;
```

<LiveDemo name="l76-1/BoundaryDemo" />

**Line by line:**

1. `getDerivedStateFromError` runs when a component below throws an error. It returns the new state.
2. `componentDidCatch` is the place to report the error, for example to a monitoring service.
3. `render` shows either the fallback or the normal content.

In development, Vite may show its own error message on top of the page. Close it with Escape to see your fallback.

## In practice: `react-error-boundary`

You don't have to write the class yourself. The small library `react-error-boundary` adds an important feature: **trying again**.

```powershell
npm install react-error-boundary
```

```tsx
// src/RetryDemo.tsx
import { useState } from "react";
import { ErrorBoundary } from "react-error-boundary";
import type { FallbackProps } from "react-error-boundary";

function ErrorMessage({ error, resetErrorBoundary }: FallbackProps) {
  return (
    <div role="alert" className="card">
      <p>Something went wrong: {error instanceof Error ? error.message : "unknown"}</p>
      <button onClick={resetErrorBoundary}>Try again</button>
    </div>
  );
}

function Weather({ city }: { city: string }) {
  if (city === "") throw new Error("Please choose a city");
  return <p>☀️ It is sunny in {city}.</p>;
}

function RetryDemo() {
  const [city, setCity] = useState("Yerevan");

  return (
    <div>
      <button onClick={() => setCity("")}>Remove the city</button>
      <ErrorBoundary
        FallbackComponent={ErrorMessage}
        onReset={() => setCity("Yerevan")}
        onError={(error) => console.info("Send this to a monitoring service:", error)}
      >
        <Weather city={city} />
      </ErrorBoundary>
    </div>
  );
}

export default RetryDemo;
```

<LiveDemo name="l76-2/RetryDemo" />

- `FallbackComponent` receives the error and a function to start again.
- `onReset` removes the **reason** for the error. Without it, the same error would appear again immediately.
- `resetKeys={[city]}` is another option: the boundary resets by itself when one of these values changes.
- In the fallback, `error` can be anything that was thrown, so we check it with `instanceof` (Lesson 35).

## What an error boundary does **not** catch

| Error in | Caught? | What to do |
| --- | --- | --- |
| Rendering, effects | Yes | |
| An event handler (`onClick`) | **No** | `try/catch` |
| `setTimeout`, normal promises | **No** | `try/catch`, then show it with state |
| The function given to `startTransition` | Yes | See Lesson 78 |
| The boundary itself | **No** | A second boundary above |

**Why not event handlers?** They don't run while rendering. The page is still complete, so React doesn't have to remove anything.

If you want to send such an error to the boundary anyway, the library offers `showBoundary`:

```tsx
const { showBoundary } = useErrorBoundary();

async function handleLoad() {
  try {
    await loadReport();
  } catch (error) {
    showBoundary(error);
  }
}
```

## Where to put boundaries

1. **One around the whole app**, so there is never a blank page.
2. **One for each page or large area**, so that the navigation keeps working.
3. **One around risky parts**: charts, foreign components, content from users.

Not around each button. Ask: "If this part is missing, is the rest still useful?"

## Expected and unexpected errors

| | Expected | Unexpected |
| --- | --- | --- |
| Examples | Wrong password, no connection, not found | A bug, broken data |
| Tool | State and a clear message | Error boundary |

Don't use an error boundary for "wrong password". The user should correct the input, not see an emergency screen.

**A good message** says what happened in simple words, what still works, and what the user can do. "Error: undefined is not a function" helps nobody.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| The boundary inside the component that fails | It must be **above** it |
| No way to try again | Offer `resetErrorBoundary` |
| Catching errors and not reporting them | Use `onError` |

## Exercises

**Exercise 1.** Is this error caught?

```tsx
<ErrorBoundary fallback={<p>Error</p>}>
  <button onClick={() => { throw new Error("Oops"); }}>Click</button>
</ErrorBoundary>
```

**Exercise 2.** Why doesn't this work?

```tsx
function Page() {
  const data = JSON.parse("broken");
  return (
    <ErrorBoundary fallback={<p>Error</p>}>
      <p>{data.title}</p>
    </ErrorBoundary>
  );
}
```

## Solutions

**Exercise 1.** No, because it happens in an event handler. The error appears in the console, and the button stays on the page.

**Exercise 2.** The error happens in `Page` itself, which is **above** the boundary. Move the calculation into a child component, or put the boundary around `<Page />`.
