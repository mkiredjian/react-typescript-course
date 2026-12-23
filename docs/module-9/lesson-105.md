# Lesson 105: Kinds of state, and where they belong

Module 9, Chapter 1. The goal is to find the right place for each piece of data **before** you choose a library.

## The question everybody asks

"Do I need Redux?" It is the wrong first question. A better one is: **what kind of state do I have?** In many apps, most of the "global state" disappears when you answer it.

## Six kinds of state

| Kind | Example | Best place |
| --- | --- | --- |
| Local UI state | Is this menu open? | `useState` in the component |
| Shared UI state | The selected row, used by two neighbors | `useState` in the parent (Lesson 53) |
| Form state | The text in the fields | The form, or React Hook Form (Module 11) |
| Address | Filter, page number, open product | The URL (Lessons 86 and 87) |
| Server data | Products, orders, the user | TanStack Query (Lessons 96–99) |
| **Global client state** | Cart, theme, an unfinished drawing | Context, Zustand or Redux |

Only the last row needs a tool from this module.

A few years ago, people put **everything** into Redux, also the data from the server. That needed a lot of code for loading, errors and caching. Today a library for server data does this work, and the rest is often surprisingly small.

## How to find the place

```text
Does it come from a server?            ── yes ──►  TanStack Query
        │ no
Should a shared link contain it?       ── yes ──►  URL
        │ no
Can I calculate it from other data?    ── yes ──►  don't store it at all
        │ no
Does only one component need it?       ── yes ──►  useState there
        │ no
Are the components close together?     ── yes ──►  useState in the common parent
        │ no
Does it change rarely?                 ── yes ──►  context
        │ no
                                                   Zustand or Redux Toolkit
```

Go through the questions from top to bottom, and stop at the first "yes".

## Example: an online shop

| Data | Place | Why |
| --- | --- | --- |
| List of products | TanStack Query | It belongs to the server |
| Selected category | URL | Someone may share the link |
| Number of items in the cart | Calculated | It follows from the cart |
| The cart | Global store | Header, product page and checkout need it, and it changes often |
| Is the cart panel open? | Global store or parent | Depends on who opens it |
| Quantity field on a product page | `useState` | Nobody else needs it before the click on "Add" |
| Light or dark mode | Context or a store | Everybody needs it, and it changes rarely |

If the cart is saved on the server, for example to use it on the phone too, it becomes **server data**, and TanStack Query is the right place.

## Three rules for good state

### 1. Store everything only once

**Original:**

```tsx
type State = {
  products: Product[];
  selectedProduct: Product | null; // ❌ a copy of an entry in the list
};
```

**Improved:**

```tsx
type State = {
  products: Product[];
  selectedId: number | null;
};

const selected = state.products.find((product) => product.id === state.selectedId);
```

**The difference:** when the price in the list changes, the copy still has the old price. With the id, there is only one truth.

It is the same rule as in a relational database: a foreign key, not a copied row.

### 2. Don't store what you can calculate

```tsx
type State = {
  items: CartItem[];
  total: number;   // ❌ someone will forget to update it
  isEmpty: boolean; // ❌
};
```

Calculate `total` and `isEmpty` from `items`.

### 3. Make impossible states impossible

```tsx
type State = { isLoading: boolean; error: string | null; data: Order | null }; // ❌ 8 combinations

type State =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "success"; data: Order }; // ✅ exactly 3
```

This is a discriminated union (Lesson 37). It works in every state library.

## Lists with ids: normalized state

If many parts of the app change single entries, a list can be slow and awkward, because you always have to search. Then store the entries by their id:

```ts
// A list
const list = [
  { id: 1, name: "Laptop" },
  { id: 2, name: "Mouse" },
];

// Normalized
const normalized = {
  ids: [1, 2],
  entities: {
    1: { id: 1, name: "Laptop" },
    2: { id: 2, name: "Mouse" },
  },
};
```

| | List | Normalized |
| --- | --- | --- |
| Read one | Search through the list | `entities[2]` |
| Change one | `map` over all | Replace one property |
| Order | Included | In `ids` |
| Code | Simple | A little more |

For 50 products, a list is fine. Think about it when several kinds of data point to each other, for example posts, comments and users.

## Common mistakes

| Mistake | Better |
| --- | --- |
| Choosing the library first | First sort the data |
| Server data in a global store | TanStack Query |
| An open menu in the global store | Local state |
| Global "because we may need it later" | Move it later. That takes ten minutes |

## Exercises

**Exercise 1.** Find the place: (a) the text in a chat field that isn't sent yet, (b) the messages of the chat, (c) the open chat, (d) the number of unread messages, (e) the language of the app.

**Exercise 2.** What is wrong with this state?

```tsx
const [tasks, setTasks] = useState<Task[]>([]);
const [doneTasks, setDoneTasks] = useState<Task[]>([]);
const [doneCount, setDoneCount] = useState(0);
```

**Exercise 3.** Take an app that you use every day, such as your email. Write down five pieces of data and their place.

## Solutions

**Exercise 1.** (a) Local state. If it should survive when you switch to another chat, a global store with one text per chat. (b) Server data. (c) The URL. (d) Usually from the server, or calculated from the messages. (e) Context, saved in the browser or in the profile of the user.

**Exercise 2.** `doneTasks` and `doneCount` can be calculated: `tasks.filter((task) => task.isDone)`. With three states, one of them will be wrong some day.

**Exercise 3.** An example: the list of emails (server), the open email (URL), the search text (URL), the text of a new email (form, saved as a draft on the server), selected checkboxes (state in the list).
