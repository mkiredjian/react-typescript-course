# Lesson 49: Lists and keys

Module 4, Chapter 2. The goal is to show lists of data, and to understand why React asks for a `key`. This lesson also reviews Chapter 2.

## A simple list

React shows every element of an array. So you use `map` to change data into JSX:

```tsx
// src/NameList.tsx
const names = ["Anna", "Ben", "Carla"];

function NameList() {
  return (
    <ul>
      {names.map((name) => (
        <li key={name}>{name}</li>
      ))}
    </ul>
  );
}

export default NameList;
```

<LiveDemo name="l49-1/NameList" />

**Step by step:**

1. `names.map(...)` calls the function once for each name.
2. Each call returns one `<li>`.
3. The result is an array of three elements, and React shows all of them.

Without `key`, the console shows this warning: `Each child in a list should have a unique "key" prop.`

## A realistic list

```tsx
// src/ProductTable.tsx
type Product = {
  id: number;
  name: string;
  price: number;
  inStock: boolean;
};

type ProductTableProps = {
  products: Product[];
};

function ProductTable({ products }: ProductTableProps) {
  if (products.length === 0) {
    return <p>No products found.</p>;
  }

  return (
    <table>
      <thead>
        <tr>
          <th>Name</th>
          <th>Price</th>
          <th>Available</th>
        </tr>
      </thead>
      <tbody>
        {products.map((product) => (
          <tr key={product.id}>
            <td>{product.name}</td>
            <td>${product.price}</td>
            <td>{product.inStock ? "Yes" : "No"}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default ProductTable;
```

```tsx
// src/App.tsx
import ProductTable from "./ProductTable";

const products = [
  { id: 1, name: "Laptop", price: 900, inStock: true },
  { id: 2, name: "Mouse", price: 20, inStock: true },
  { id: 3, name: "Desk", price: 300, inStock: false },
];

function App() {
  return <ProductTable products={products} />;
}

export default App;
```

<LiveDemo name="l49-2/App" />

You can also filter and sort before `map`, as in Lesson 19.

## Why does React need keys?

When a list changes, React compares the old and the new version. It must know which element is which.

Imagine a class of children without names. If one child leaves, the teacher can only say "there is one fewer". With names, the teacher knows **who** left. A key is the name of an element.

With good keys, React can:

- move an element instead of creating it again,
- remove exactly the right one,
- keep the state (such as typed text) with the correct element.

## The index is a dangerous key

You will often see `items.map((item, index) => <li key={index}>`. The warning disappears, but a bug may appear.

**Try it.** Type something into the field next to **Anna**, then press "Remove first" in both lists:

```tsx
// src/KeyDemo.tsx
import { useState } from "react";

function KeyDemo() {
  const [names, setNames] = useState(["Anna", "Ben", "Carla"]);

  return (
    <div>
      <button onClick={() => setNames(names.slice(1))}>Remove first</button>
      <button onClick={() => setNames(["Anna", "Ben", "Carla"])}>Reset</button>

      <h4>key = index (wrong)</h4>
      {names.map((name, index) => (
        <p key={index}>
          {name} <input aria-label={`Note for ${name}, index`} />
        </p>
      ))}

      <h4>key = name (correct)</h4>
      {names.map((name) => (
        <p key={name}>
          {name} <input aria-label={`Note for ${name}, name`} />
        </p>
      ))}
    </div>
  );
}

export default KeyDemo;
```

<LiveDemo name="l49-3/KeyDemo" />

**What happens in the first list?** After Anna is removed, Ben gets index 0. React sees "the element with key 0 is still here", keeps the old input with Anna's text, and only changes the name. Now Anna's note stands next to Ben.

In the second list, React sees that the key `Anna` is gone, so it removes her input.

(`useState` and `onClick` are the topics of the next lessons.)

## Rules for keys

1. **Use an id from your data.** This is almost always the best choice.
2. **The key must be unique among its siblings**, not in the whole app.
3. **The key must stay the same** between renders. Never use `Math.random()` as a key. It creates every element again each time, and all inputs lose their content.
4. **Put the key on the outermost element** that `map` returns.

If your data has no id, create one when you create the data: `crypto.randomUUID()`.

**The index is acceptable** only if the list never changes its order, nothing is added or removed, and the elements have no state.

### Keys on components and fragments

```tsx
{products.map((product) => (
  <ProductCard key={product.id} product={product} />
))}
```

The key belongs on `<ProductCard>`, not on the HTML inside it. The component can't read the key. If it needs the id, send it as a normal prop too.

The short fragment `<>` can't have a key. Use `<Fragment key={item.id}>`, imported from `react`.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `map((p) => { <li>...</li> })` shows nothing | Use parentheses instead of braces, or write `return` |
| `key={Math.random()}` | Use an id from the data |
| The key is on an inner element | Move it to the outermost one |

## Exercises

**Exercise 1 (coding).** Show a list of tasks with a title and `done`. Show a ✅ or ⬜ before each title.

**Exercise 2 (coding).** Show only the products under $100, sorted by price.

**Exercise 3.** The console shows a key warning for this code, although there is a key. Why?

```tsx
{users.map((user) => (
  <div>
    <h3 key={user.id}>{user.name}</h3>
  </div>
))}
```

## Solutions

**Exercise 1**

```tsx
// src/TaskList.tsx
type Task = { id: number; title: string; done: boolean };

function TaskList({ tasks }: { tasks: Task[] }) {
  return (
    <ul>
      {tasks.map((task) => (
        <li key={task.id}>
          {task.done ? "✅" : "⬜"} {task.title}
        </li>
      ))}
    </ul>
  );
}

export default TaskList;
```

**Exercise 2**

```tsx
// src/CheapProducts.tsx
type Product = { id: number; name: string; price: number };

function CheapProducts({ products }: { products: Product[] }) {
  const cheapProducts = products
    .filter((product) => product.price < 100)
    .toSorted((a, b) => a.price - b.price);

  return (
    <ul>
      {cheapProducts.map((product) => (
        <li key={product.id}>
          {product.name}: ${product.price}
        </li>
      ))}
    </ul>
  );
}

export default CheapProducts;
```

We use `toSorted`, not `sort`, because props must not be changed.

**Exercise 3.** The key is on the inner `<h3>`. The outermost element is the `<div>`, so the key belongs there.

## Chapter 2 review

**Key takeaways**

- Use early returns, ternaries and `&&` to choose what to show.
- Think about four states: loading, error, empty and data.
- Use `map` for lists and an id as the key.

**Terminology**

| Term | Meaning |
| --- | --- |
| Conditional rendering | Showing UI only in some situations |
| Key | The identity of an element in a list |
| Siblings | Elements with the same parent |

**Knowledge assessment**

1. What is wrong with `{items.length && <List />}`?
2. When may you use the index as a key?
3. Where does the key go: on the component you use in `map`, or inside it?

::: details Show the answers
1. For an empty list, the page shows `0`.
2. Only for a list that never changes and has no state inside.
3. On the component that you use in `map`.
:::
