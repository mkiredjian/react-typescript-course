# Lesson 51: State with useState

Module 4, Chapter 3. The goal is to give components a memory.

## Why do we need state?

Let's try to build a counter with a normal variable:

```tsx
function BrokenCounter() {
  let count = 0;

  return <button onClick={() => (count = count + 1)}>Count: {count}</button>;
}
```

You click, but the button always says `Count: 0`. There are two reasons:

1. **React doesn't know that something changed**, so it doesn't call the component again.
2. **Local variables are not kept.** Even if React rendered again, `let count = 0` would start from zero.

**State** solves both problems. React stores the value outside your function, and renders again when it changes.

## A simple example

```tsx
// src/Counter.tsx
import { useState } from "react";

function Counter() {
  const [count, setCount] = useState(0);

  return (
    <div>
      <p>Count: {count}</p>
      <button onClick={() => setCount(count + 1)}>Add</button>
      <button onClick={() => setCount(0)}>Reset</button>
    </div>
  );
}

export default Counter;
```

<LiveDemo name="l51-1/Counter" />

**Line by line:**

1. `useState(0)` asks React for a piece of state. `0` is the **initial value**, used only the first time.
2. It returns a pair: the current value, and a function to change it.
3. We name them `count` and `setCount`. The pattern `[thing, setThing]` is a convention.
4. `setCount(count + 1)` stores the new value and asks React to render again.

`useState` is a **hook**: a special function that connects your component to a feature of React. The names of all hooks start with `use`.

## What happens after a click?

1. The click calls `setCount(1)`.
2. React stores 1 and plans a new render.
3. React calls `Counter()` again.
4. This time, `useState(0)` returns `1`. The initial value is ignored.
5. React updates only the text on the page.

## Each component has its own state

```tsx
// src/App.tsx
import Counter from "./Counter";

function App() {
  return (
    <main>
      <Counter />
      <Counter />
    </main>
  );
}

export default App;
```

<LiveDemo name="l51-2/App" />

Click in one counter, and the other doesn't change. The state belongs to the **place** in the component tree, not to the function.

## Types

TypeScript infers the type from the initial value. Write it yourself when that value doesn't show the whole truth:

| Code | Type |
| --- | --- |
| `useState(0)` | `number` |
| `useState("")` | `string` |
| `useState<User \| null>(null)` | A user or nothing |
| `useState<Product[]>([])` | A list of products |
| `useState<"list" \| "grid">("list")` | Exactly two values |

## A realistic example

```tsx
// src/ProductOptions.tsx
import { useState } from "react";

type Size = "S" | "M" | "L";
const SIZES: Size[] = ["S", "M", "L"];
const PRICE = 25;

function ProductOptions() {
  const [size, setSize] = useState<Size | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [isGift, setIsGift] = useState(false);

  const total = quantity * PRICE + (isGift ? 5 : 0);

  return (
    <section className="card">
      <h3>T-shirt</h3>

      <div>
        {SIZES.map((option) => (
          <button
            key={option}
            onClick={() => setSize(option)}
            aria-pressed={size === option}
          >
            {option}
          </button>
        ))}
      </div>

      <div>
        <button onClick={() => setQuantity(quantity - 1)} disabled={quantity === 1}>
          −
        </button>{" "}
        {quantity}{" "}
        <button onClick={() => setQuantity(quantity + 1)}>+</button>
      </div>

      <label>
        <input
          type="checkbox"
          checked={isGift}
          onChange={(event) => setIsGift(event.target.checked)}
        />{" "}
        Gift wrapping ($5)
      </label>

      <p>Total: ${total}</p>
      <button disabled={size === null}>
        {size === null ? "Choose a size" : "Add to cart"}
      </button>
    </section>
  );
}

export default ProductOptions;
```

<LiveDemo name="l51-3/ProductOptions" />

**What to notice:**

- One component can have several pieces of state.
- `aria-pressed` tells screen readers which size is selected, and we can use it for styling.
- `disabled={quantity === 1}` prevents a quantity of zero.
- **`total` is not state.** It is calculated from other state in each render.

## Don't store what you can calculate

**Original:**

```tsx
const [quantity, setQuantity] = useState(1);
const [total, setTotal] = useState(25);

function increase() {
  setQuantity(quantity + 1);
  setTotal((quantity + 1) * PRICE);
}
```

**Improved:**

```tsx
const [quantity, setQuantity] = useState(1);
const total = quantity * PRICE;
```

**The difference:** in the first version, you must update two values together, and one day somebody forgets. In the second, `total` can never be wrong. This is called **derived data**.

Before you add state, ask:

1. Does it change over time? If not, use a constant.
2. Does the parent send it? Then it is a prop.
3. Can you calculate it? Then calculate it.

## Rules of hooks

1. Call hooks only **at the top level** of a component, never inside an `if`, a loop or an event handler.
2. Call hooks only in **components** or in your own hooks.

React recognizes your state by the **order** of the calls. If a hook is sometimes skipped, the order changes, and the values get mixed up. The linter in your project reports mistakes.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `count = count + 1` | `setCount(count + 1)` |
| `onClick={setCount(5)}` | `onClick={() => setCount(5)}`. The first form causes endless rendering. |
| `useState([])` for a list | `useState<Product[]>([])` |
| State for calculated values | Calculate them during the render |

## Exercises

**Exercise 1 (coding).** Write `Toggle`: a button that switches a text between visible and hidden.

**Exercise 2 (coding).** Write `StarRating`: five stars that the user can click. Show the selected number.

**Exercise 3.** Which of these should be state: the text in a search field, the list of results filtered by that text, the shop's name, whether a menu is open?

## Solutions

**Exercise 1**

```tsx
// src/Toggle.tsx
import { useState } from "react";

function Toggle() {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <div>
      <button onClick={() => setIsVisible(!isVisible)}>
        {isVisible ? "Hide" : "Show"}
      </button>
      {isVisible && <p>Here is the secret text.</p>}
    </div>
  );
}

export default Toggle;
```

**Exercise 2**

```tsx
// src/StarRating.tsx
import { useState } from "react";

function StarRating() {
  const [rating, setRating] = useState(0);

  return (
    <div>
      {[1, 2, 3, 4, 5].map((star) => (
        <button key={star} onClick={() => setRating(star)} aria-label={`${star} stars`}>
          {star <= rating ? "★" : "☆"}
        </button>
      ))}
      <p>{rating === 0 ? "Not rated yet" : `You gave ${rating} of 5`}</p>
    </div>
  );
}

export default StarRating;
```

<LiveDemo name="l51-4/StarRating" />

You store only the number. Which stars are filled is calculated.

**Exercise 3.** The search text and whether the menu is open. The filtered results can be calculated, and the shop's name never changes.
