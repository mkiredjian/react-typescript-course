# Lesson 48: Conditional rendering

Module 4, Chapter 2. The goal is to show different UI in different situations: loading, empty, error, logged in or logged out.

## Four techniques

React has no special syntax for conditions. You use the JavaScript from Lesson 17.

| Technique | Use it when |
| --- | --- |
| Early `return` | The whole component looks different |
| Ternary, `a ? b : c` | You choose between two things |
| `&&` | You show something or nothing |
| A variable or lookup table | There are several cases |

## Simple examples

### Early return

```tsx
// src/Welcome.tsx
type WelcomeProps = {
  userName: string | null;
};

function Welcome({ userName }: WelcomeProps) {
  if (userName === null) {
    return <p>Please log in.</p>;
  }

  return <p>Welcome back, {userName}!</p>;
}

export default Welcome;
```

After the `if`, TypeScript knows that `userName` is a string.

### Ternary

```tsx
<button>{isOpen ? "Close" : "Open"}</button>
```

### `&&`

```tsx
{unreadCount > 0 && <span>{unreadCount} new messages</span>}
```

## The famous `0` bug

```tsx
{unreadCount && <span>{unreadCount} new messages</span>}
```

If `unreadCount` is 0, the page shows a lonely **0**. The result of `0 && ...` is `0`, and React shows numbers. Always write a real condition on the left: `unreadCount > 0`.

## A realistic example: four states

Almost every screen that shows data has four situations. Many beginners think only of the last one:

1. Loading
2. Error
3. Empty
4. Data

```tsx
// src/OrderList.tsx
type OrderState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "success"; orders: string[] };

type OrderListProps = {
  state: OrderState;
};

function OrderList({ state }: OrderListProps) {
  if (state.status === "loading") {
    return <p>Loading your orders...</p>;
  }

  if (state.status === "error") {
    return <p role="alert">Something went wrong: {state.message}</p>;
  }

  if (state.orders.length === 0) {
    return <p>You have no orders yet.</p>;
  }

  return <p>Your orders: {state.orders.join(", ")}</p>;
}

export default OrderList;
```

```tsx
// src/App.tsx
import OrderList from "./OrderList";

function App() {
  return (
    <main>
      <OrderList state={{ status: "loading" }} />
      <OrderList state={{ status: "error", message: "No connection" }} />
      <OrderList state={{ status: "success", orders: [] }} />
      <OrderList state={{ status: "success", orders: ["Laptop", "Mouse"] }} />
    </main>
  );
}

export default App;
```

<LiveDemo name="l48-1/App" />

This is the discriminated union from Lesson 37. The special cases leave first, so the last line is the normal case.

`role="alert"` tells screen readers to announce the message.

## Several cases: a lookup table

**Original:** a ternary inside a ternary is hard to read.

```tsx
{status === "new" ? "🆕 New" : status === "paid" ? "💳 Paid" : "🚚 Shipped"}
```

**Improved:**

```tsx
// src/StatusLabel.tsx
type Status = "new" | "paid" | "shipped";

const labels: Record<Status, string> = {
  new: "🆕 New",
  paid: "💳 Paid",
  shipped: "🚚 Shipped",
};

function StatusLabel({ status }: { status: Status }) {
  return <span>{labels[status]}</span>;
}

export default StatusLabel;
```

**The difference:** the cases are data, not logic. If you add a new status, TypeScript asks for its label.

## Hide it with CSS, or don't render it?

| | Don't render: `{isOpen && <Menu />}` | Hide with CSS |
| --- | --- | --- |
| In the DOM? | No | Yes |
| State inside | Lost when it disappears | Kept |
| Use it for | Most situations | Tabs that must keep what the user typed |

React 19.2 added a component for the second case: `<Activity mode="hidden">` hides its content and keeps the state. You won't need it often.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `{list.length && <List />}` | `{list.length > 0 && <List />}` |
| Writing `if` inside the JSX braces | Put it before the `return`, or use a ternary |
| Forgetting the empty state | Always ask: "What does a new user see?" |

## Exercises

**Exercise 1 (coding).** Write `StockInfo` with `count`. Show "Sold out" for 0, "Only 3 left!" for 5 or fewer, and "In stock" for more.

**Exercise 2.** What appears on the page for each line if `name = ""` and `count = 0`?

```tsx
{name && <p>{name}</p>}
{count && <p>{count}</p>}
{count > 0 && <p>{count}</p>}
```

**Exercise 3 (coding).** Write `Avatar` with a name and an optional image address. Without an image, show the first letter.

## Solutions

**Exercise 1**

```tsx
// src/StockInfo.tsx
function StockInfo({ count }: { count: number }) {
  if (count === 0) return <p>Sold out</p>;
  if (count <= 5) return <p>Only {count} left!</p>;
  return <p>In stock</p>;
}

export default StockInfo;
```

**Exercise 2.** The first shows nothing, because React doesn't show an empty text. The second shows `0`. The third shows nothing, because the result is `false`.

**Exercise 3**

```tsx
// src/Avatar.tsx
type AvatarProps = {
  name: string;
  imageUrl?: string;
};

function Avatar({ name, imageUrl }: AvatarProps) {
  if (imageUrl === undefined) {
    return <span aria-label={name}>{name[0]?.toUpperCase() ?? "?"}</span>;
  }

  return <img src={imageUrl} alt={name} width={40} height={40} />;
}

export default Avatar;
```
