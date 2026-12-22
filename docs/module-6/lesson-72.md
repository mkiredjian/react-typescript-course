# Lesson 72: Component architecture

Module 6, Chapter 1. The goal is to divide an app into components that stay easy to change, even when the app grows.

## Why does it matter?

A component with 600 lines works on the day it is written. Three months later, nobody dares to touch it. Good architecture means one thing: **a change in one place doesn't break another place**.

## How to find the right components

Take a drawing of the page and ask for each part:

1. **Does it have its own job?** You can name it in two or three words, such as "price filter".
2. **Does it repeat?** Then it is a component that you use in `map`.
3. **Does it change for its own reasons?** The header and the product list change for different reasons, so they don't belong together.

**Java developers:** this is the single responsibility principle, applied to UI.

| Sign | Meaning |
| --- | --- |
| You need comments such as `{/* Filter section */}` | This section wants to be a component |
| Many states that have nothing to do with each other | Several components in one |
| A component that only passes on one prop | Perhaps too many components |
| You can't find a good name | The division is probably wrong |

There is no correct number of lines. A clear component with 150 lines is better than five tiny ones that you must read together to understand anything.

## Two kinds of components

An old and useful idea is to separate **data** from **appearance**:

| | Presentation component | Container component |
| --- | --- | --- |
| Question | How does it look? | Where does the data come from? |
| Receives data | Through props | From hooks, a server, a store |
| State | None, or only for the UI | The data |
| Examples | `Button`, `ProductTable` | `ProductPage` |
| Reusable? | Yes | Rarely |

### Original: everything in one component

```tsx
function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [onlyOpen, setOnlyOpen] = useState(false);

  useEffect(() => {
    // loading, errors, race conditions ...
  }, []);

  return (
    <div>
      {/* 80 lines of filter and table */}
    </div>
  );
}
```

### Improved

```ts
// src/orders.ts
export type Order = { id: number; customer: string; total: number; isOpen: boolean };

const orders: Order[] = [
  { id: 101, customer: "Anna", total: 920, isOpen: true },
  { id: 102, customer: "Ben", total: 40, isOpen: false },
  { id: 103, customer: "Carla", total: 300, isOpen: true },
];

export async function fetchOrders(): Promise<Order[]> {
  await new Promise((resolve) => setTimeout(resolve, 600));
  return orders;
}
```

```tsx
// src/OrderTable.tsx
import type { Order } from "./orders";

function OrderTable({ orders }: { orders: Order[] }) {
  if (orders.length === 0) return <p>No orders.</p>;

  return (
    <table>
      <thead>
        <tr>
          <th>Number</th>
          <th>Customer</th>
          <th>Total</th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>
        {orders.map((order) => (
          <tr key={order.id}>
            <td>{order.id}</td>
            <td>{order.customer}</td>
            <td>${order.total}</td>
            <td>{order.isOpen ? "Open" : "Closed"}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default OrderTable;
```

```ts
// src/useOrders.ts
import { useEffect, useState } from "react";
import { fetchOrders } from "./orders";
import type { Order } from "./orders";

export function useOrders() {
  const [orders, setOrders] = useState<Order[] | null>(null);

  useEffect(() => {
    let isCurrent = true;
    fetchOrders().then((data) => {
      if (isCurrent) setOrders(data);
    });
    return () => {
      isCurrent = false;
    };
  }, []);

  return { orders: orders ?? [], isLoading: orders === null };
}
```

```tsx
// src/OrdersPage.tsx
import { useState } from "react";
import OrderTable from "./OrderTable";
import { useOrders } from "./useOrders";

function OrdersPage() {
  const { orders, isLoading } = useOrders();
  const [onlyOpen, setOnlyOpen] = useState(false);

  if (isLoading) return <p>Loading orders...</p>;

  const visibleOrders = onlyOpen ? orders.filter((order) => order.isOpen) : orders;

  return (
    <section>
      <label>
        <input
          type="checkbox"
          checked={onlyOpen}
          onChange={(event) => setOnlyOpen(event.target.checked)}
        />{" "}
        Only open orders
      </label>
      <OrderTable orders={visibleOrders} />
    </section>
  );
}

export default OrdersPage;
```

<LiveDemo name="l72-1/OrdersPage" />

(The error state is left out here, to keep the example short. Lesson 61 shows it.)

**The difference:**

| File | Its only job | When does it change? |
| --- | --- | --- |
| `orders.ts` | Talk to the server | The API changes |
| `useOrders.ts` | Manage loading | You switch to TanStack Query |
| `OrderTable.tsx` | Show orders | The design changes |
| `OrdersPage.tsx` | Put everything together | The features change |

You can now test `OrderTable` with three invented orders, without a server.

## Containers today: hooks

In the past, developers wrote a separate container **component** for each presentation component. Today, the "container" is usually a **custom hook**, such as `useOrders`. The idea is the same, but there is less code.

So don't create a `ProductListContainer` for every `ProductList`. Ask only: "Is this component about data or about appearance?" If it is about both, and it is growing, separate them.

## Where do files belong?

Keep files together that change together:

```text
features/
├── orders/
│   ├── OrdersPage.tsx
│   ├── OrderTable.tsx
│   ├── orders.ts
│   └── useOrders.ts
└── products/
```

If you delete the feature "orders", you delete one folder. Module 14 covers this in detail.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| Dividing everything at the start | Write it, then divide it when it hurts |
| A UI component that loads its own data | Send the data as props |
| Components called `Helper`, `Wrapper` or `Manager` | Find the real job and name it |

## Exercises

**Exercise 1.** Divide this page into components: a header with a logo and a search field, a list of articles (each with a picture, a title and a "Save" button), and a sidebar with the saved articles. Where does the state "saved articles" live?

**Exercise 2.** Presentation or container? `Avatar`, `UserSettingsPage`, `PriceTag`, `useCart`.

## Solutions

**Exercise 1.** `Header` with `SearchField`, `ArticleList` with `ArticleCard`, and `SavedArticles`. The saved articles are needed in the list and in the sidebar, so the state lives in their common parent, the page.

**Exercise 2.** `Avatar` and `PriceTag` are presentation components. `UserSettingsPage` is a container. `useCart` is the data part as a hook.
