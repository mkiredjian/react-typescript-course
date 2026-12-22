# Lesson 80: Long lists

Module 6, Chapter 3. The goal is to show thousands of entries without a slow page. This lesson also reviews Chapter 3.

## What problem does it solve?

A table with 10,000 rows creates perhaps 60,000 HTML elements. React must create them, and the browser must calculate the layout of each one. The user sees only 20 rows.

There are three solutions:

| Solution | How it works | Good for |
| --- | --- | --- |
| **Pagination** | 20 rows for each page | Tables in business apps |
| **Load more** | A button or scrolling adds the next 20 | News, photos, search results |
| **Virtualization** | All rows can be scrolled, but only the visible ones exist | Very long lists, logs, chats |

**Choose pagination first.** It is simple, the address of a page can be shared, and the server sends less data. Module 8 combines it with an API.

## Example 1: pagination

```tsx
// src/PaginationDemo.tsx
import { useState } from "react";

const PAGE_SIZE = 5;
const products = Array.from({ length: 23 }, (_, index) => `Product ${index + 1}`);

function PaginationDemo() {
  const [page, setPage] = useState(1);

  const pageCount = Math.ceil(products.length / PAGE_SIZE);
  const start = (page - 1) * PAGE_SIZE;
  const visible = products.slice(start, start + PAGE_SIZE);

  return (
    <div>
      <ul>
        {visible.map((product) => (
          <li key={product}>{product}</li>
        ))}
      </ul>
      <button onClick={() => setPage(page - 1)} disabled={page === 1}>
        Back
      </button>
      <button onClick={() => setPage(page + 1)} disabled={page === pageCount}>
        Next
      </button>
      <p>
        Page {page} of {pageCount}
      </p>
    </div>
  );
}

export default PaginationDemo;
```

<LiveDemo name="l80-1/PaginationDemo" />

- `Math.ceil` rounds up: 23 products need 5 pages.
- Only `page` is state. Everything else is calculated.
- If you add a filter, go back to page 1 when it changes. Otherwise the user may be on page 5 of 2.

## Example 2: virtualization

The idea: a scrollable box contains one very tall element, so the scroll bar has the right size. In it, only the visible rows exist, each at its calculated position.

```text
┌──────────────┐
│ (empty space)│  rows 1–99 don't exist
├──────────────┤
│ Row 100      │ ◄─ visible
│ Row 101      │
│ Row 102      │
├──────────────┤
│ (empty space)│  rows 103–10,000 don't exist
└──────────────┘
```

A library does the calculation. We use TanStack Virtual:

```powershell
npm install @tanstack/react-virtual
```

```tsx
// src/VirtualDemo.tsx
import { useRef } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";

const rows = Array.from({ length: 10_000 }, (_, index) => `Row ${index + 1}`);

function VirtualDemo() {
  const scrollRef = useRef<HTMLDivElement>(null);

  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => 32,
    overscan: 5,
  });

  const visibleRows = virtualizer.getVirtualItems();

  return (
    <div>
      <div
        ref={scrollRef}
        className="card"
        style={{ height: 200, overflowY: "auto", padding: 0 }}
      >
        <div style={{ height: virtualizer.getTotalSize(), position: "relative" }}>
          {visibleRows.map((item) => (
            <div
              key={item.key}
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                height: item.size,
                transform: `translateY(${item.start}px)`,
                paddingLeft: 12,
              }}
            >
              {rows[item.index]}
            </div>
          ))}
        </div>
      </div>
      <p>
        {rows.length} rows, but only {visibleRows.length} exist in the page.
      </p>
    </div>
  );
}

export default VirtualDemo;
```

<LiveDemo name="l80-2/VirtualDemo" />

**Line by line:**

1. `count` is the number of all rows.
2. `getScrollElement` returns the box that scrolls.
3. `estimateSize` is the height of one row in pixels.
4. `overscan: 5` creates five extra rows above and below, so nothing is empty while scrolling quickly.
5. `getTotalSize()` is the height of all rows together.
6. `transform` moves each row to its place.

::: warning React Compiler
TanStack Virtual returns functions that give new results without a new prop or state. The React Compiler can't see that. If you use both together, check the current documentation of the library first.
:::

### The price of virtualization

- `Ctrl+F` in the browser doesn't find rows that don't exist.
- Screen readers get less information about the list.
- Different row heights make it more complicated.

Use it only if pages don't fit your purpose.

## Good to know: CSS can help

```css
.row {
  content-visibility: auto;
  contain-intrinsic-size: auto 48px;
}
```

This tells the browser to skip the layout of invisible elements. All elements still exist, so `Ctrl+F` works. For a few hundred complex elements, this is often enough.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| Virtualizing 100 simple rows | The browser does this easily without help |
| Loading 10,000 rows from the server and showing 20 | Let the server send only one page |
| The index as a key when rows can be sorted | Use the id of the data |

## Exercises

**Exercise 1.** Which solution fits: a customer table in an admin area, a chat history, a photo gallery, a log file with 100,000 lines?

**Exercise 2 (coding).** Write "Load more" for the list of 23 products.

## Solutions

**Exercise 1.** Pagination, virtualization, load more, virtualization.

**Exercise 2**

```tsx
// src/LoadMoreDemo.tsx
import { useState } from "react";

const products = Array.from({ length: 23 }, (_, index) => `Product ${index + 1}`);

function LoadMoreDemo() {
  const [count, setCount] = useState(5);
  const visible = products.slice(0, count);

  return (
    <div>
      <p>{visible.join(", ")}</p>
      {count < products.length ? (
        <button onClick={() => setCount(count + 5)}>
          Load more ({products.length - visible.length} left)
        </button>
      ) : (
        <p>That is everything.</p>
      )}
    </div>
  );
}

export default LoadMoreDemo;
```

<LiveDemo name="l80-3/LoadMoreDemo" />

`slice` accepts a number larger than the list, so the last step needs no special case.

## Chapter 3 review

**Key takeaways**

- Measure before you optimize, and use a production build.
- Move state down, or pass slow parts as `children`. Then think about `memo`.
- Show fewer elements: pages, "load more" or virtualization.

**Terminology**

| Term | Meaning |
| --- | --- |
| Profiler | Shows which components render, how long and why |
| Pagination | Dividing a list into pages |
| Virtualization | Creating only the visible rows |
| Overscan | Some extra rows outside the visible area |

**Knowledge assessment**

1. Why is a slow app in development not always a problem?
2. `<Box><Slow /></Box>`: the state of `Box` changes. Does `Slow` render?
3. What is a disadvantage of virtualization?

::: details Show the answers
1. Development has extra checks and renders twice. Only production counts.
2. No, if `<Slow />` was created by a parent that doesn't render.
3. The browser's search doesn't find the rows that aren't visible.
:::
