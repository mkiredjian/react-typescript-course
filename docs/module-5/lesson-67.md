# Lesson 67: useMemo

Module 5, Chapter 3. The goal is to avoid repeating slow calculations, and to know when you don't need to.

## What problem does it solve?

A component function runs again in every render, with **all** its calculations. Usually this takes far less than a millisecond. But if you sort 50,000 rows, every key press in an unrelated input field may feel slow.

`useMemo` remembers a result and calculates it again only when its inputs change. This is called **memoization**. It is like writing down the answer to a difficult exercise, so you don't have to solve it again.

```tsx
const result = useMemo(() => slowCalculation(a, b), [a, b]);
```

- The first argument is a function that calculates the value.
- The second is a dependency array, with the same rules as in `useEffect`.

## Example 1: a slow calculation

```tsx
// src/PrimeDemo.tsx
import { useMemo, useState } from "react";

function countPrimes(limit: number): number {
  let count = 0;
  for (let n = 2; n <= limit; n++) {
    let isPrime = true;
    for (let i = 2; i * i <= n; i++) {
      if (n % i === 0) {
        isPrime = false;
        break;
      }
    }
    if (isPrime) count++;
  }
  return count;
}

function PrimeDemo() {
  const [limit, setLimit] = useState(100_000);
  const [text, setText] = useState("");

  const primes = useMemo(() => countPrimes(limit), [limit]);

  return (
    <div>
      <button onClick={() => setLimit(limit + 100_000)}>Increase the limit</button>
      <p>
        There are {primes} prime numbers up to {limit}.
      </p>
      <label>
        Type here, it stays fast:{" "}
        <input value={text} onChange={(event) => setText(event.target.value)} />
      </label>
    </div>
  );
}

export default PrimeDemo;
```

<LiveDemo name="l67-1/PrimeDemo" />

Each key press renders the component, but `limit` hasn't changed, so React returns the saved result. Without `useMemo`, the primes would be counted again for every letter. (`100_000` is the same as `100000`. The underscore only makes it easier to read.)

## Example 2: filtering and sorting a large list

```tsx
// src/BigList.tsx
import { useMemo, useState } from "react";

const allItems = Array.from({ length: 20_000 }, (_, index) => ({
  id: index,
  name: `Product ${(index * 7919) % 20_000}`,
}));

function BigList() {
  const [search, setSearch] = useState("");
  const [isBold, setIsBold] = useState(false);

  const results = useMemo(
    () =>
      allItems
        .filter((item) => item.name.includes(search))
        .toSorted((a, b) => a.name.localeCompare(b.name)),
    [search],
  );

  return (
    <div>
      <label>
        Search <input value={search} onChange={(event) => setSearch(event.target.value)} />
      </label>
      <label>
        <input
          type="checkbox"
          checked={isBold}
          onChange={(event) => setIsBold(event.target.checked)}
        />{" "}
        Bold
      </label>
      <p style={{ fontWeight: isBold ? "bold" : "normal" }}>
        {results.length} results. First: {results[0]?.name ?? "none"}
      </p>
    </div>
  );
}

export default BigList;
```

<LiveDemo name="l67-2/BigList" />

"Bold" doesn't change `search`, so the list isn't sorted again.

## Example 3: a stable object

`useMemo` has a second use. An object that you create in the component is **new in every render**, even with the same content. Sometimes that matters, for example for the value of a context:

```tsx
const value = useMemo(() => ({ user, logIn, logOut }), [user, logIn, logOut]);

return <AuthContext value={value}>{children}</AuthContext>;
```

Now the readers of the context render only when something has really changed. This works only if `logIn` and `logOut` are stable too, which is the topic of the next lesson.

## When should you use it?

**Not by default.** `useMemo` also has a cost: more code, more memory, and a comparison in each render.

Use it if:

1. The calculation is **noticeably slow**. Measure it.
2. Or the result is a dependency of an effect or a prop of a component with `memo` (Lesson 68).

### How to measure

```tsx
console.time("sort");
const results = sortItems(items);
console.timeEnd("sort");
```

The console shows, for example, `sort: 0.08 ms`. As a rough guide, start to think about it at about 1 ms, and test on a slower device too. The **Profiler** in React Developer Tools shows which components are slow.

## React Compiler: the future does this for you

The **React Compiler** is an additional tool that reads your code during the build and adds memoization **automatically**. With it, you write normal code, and slow calculations and unchanged components are skipped without `useMemo`, `useCallback` or `memo`.

- It isn't part of React itself. You must switch it on. Vite offers a template called `react-compiler-ts`.
- It works only if your components follow the rules: pure rendering and no mutation.
- The React team recommends relying on it in new code, and using `useMemo` only where you need exact control.

**So why learn `useMemo`?** Most existing projects contain it, many projects don't use the compiler yet, and you should understand what the compiler does.

## How does it work inside?

React stores the last result together with its dependencies. In the next render, it compares the dependencies with `Object.is`. If all are the same, it returns the stored result. It remembers only **one** result, not all previous ones.

React may forget a saved result in special situations. So your code must also be correct **without** `useMemo`. It is only for speed.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `useMemo(() => a + b, [a, b])` | Just write `a + b` |
| Missing dependencies | You see old results |
| An object as a dependency that is new in each render | `useMemo` never saves anything |
| `useMemo` for something with side effects | Use `useEffect` or an event handler |

## Alternatives

- Move constant data **outside** the component.
- Move the state **down**, into a small component. Then the slow part doesn't render at all.
- Show fewer elements: use pages, or a library for long lists (Module 6).

## Exercises

**Exercise 1.** Is `useMemo` useful here?

- a) `useMemo(() => name.toUpperCase(), [name])`
- b) `useMemo(() => buildStatistics(orders), [orders])` for 100,000 orders

**Exercise 2.** Why does this never save anything?

```tsx
const options = { limit: 10 };
const result = useMemo(() => calculate(options), [options]);
```

## Solutions

**Exercise 1.** a) No, this takes almost no time. b) Probably yes, but measure it.

**Exercise 2.** `options` is a new object in each render, so the dependency always looks different. Move `options` outside the component, or create it inside the function and use only simple values as dependencies.
