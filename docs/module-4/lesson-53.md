# Lesson 53: Updating objects and arrays in state

Module 4, Chapter 3. The goal is to change complex state without mutation. This lesson also reviews Chapter 3.

## The rule

**Never change an object or array that is in state. Create a new one.** Lesson 22 explained why: React compares addresses, and a changed object still has the same address.

```tsx
user.name = "Ben";
setUser(user); // Nothing happens on the screen

setUser({ ...user, name: "Ben" }); // Correct
```

## Objects

```tsx
// src/ProfileEditor.tsx
import { useState } from "react";

type Profile = {
  name: string;
  email: string;
  address: { city: string; country: string };
};

const initialProfile: Profile = {
  name: "Anna",
  email: "anna@example.com",
  address: { city: "Yerevan", country: "Armenia" },
};

function ProfileEditor() {
  const [profile, setProfile] = useState(initialProfile);

  return (
    <div className="card">
      <p>
        <label>
          Name{" "}
          <input
            value={profile.name}
            onChange={(event) => setProfile({ ...profile, name: event.target.value })}
          />
        </label>
      </p>
      <p>
        <label>
          City{" "}
          <input
            value={profile.address.city}
            onChange={(event) =>
              setProfile({
                ...profile,
                address: { ...profile.address, city: event.target.value },
              })
            }
          />
        </label>
      </p>
      <p>
        {profile.name} lives in {profile.address.city}, {profile.address.country}.
      </p>
    </div>
  );
}

export default ProfileEditor;
```

<LiveDemo name="l53-1/ProfileEditor" />

- `{ ...profile, name: ... }` copies everything and replaces the name.
- For the city, we copy **both levels**: the profile and the address.

**The setter replaces the whole value.** `setProfile({ name: "Ben" })` would delete the email and the address. TypeScript warns you, because properties are missing.

## Arrays

| Task | Code |
| --- | --- |
| Add at the end | `setItems([...items, newItem])` |
| Add at the start | `setItems([newItem, ...items])` |
| Remove | `setItems(items.filter((item) => item.id !== id))` |
| Change one | `setItems(items.map((item) => item.id === id ? { ...item, done: true } : item))` |
| Sort | `setItems(items.toSorted(compare))` |

Avoid `push`, `pop`, `splice`, `sort` and `reverse` on state.

## A realistic example: a shopping cart

```tsx
// src/Cart.tsx
import { useState } from "react";

type CartItem = {
  id: number;
  name: string;
  price: number;
  quantity: number;
};

const products = [
  { id: 1, name: "Laptop", price: 900 },
  { id: 2, name: "Mouse", price: 20 },
];

function Cart() {
  const [items, setItems] = useState<CartItem[]>([]);

  function handleAdd(product: (typeof products)[number]) {
    const exists = items.some((item) => item.id === product.id);

    if (exists) {
      handleChangeQuantity(product.id, 1);
    } else {
      setItems([...items, { ...product, quantity: 1 }]);
    }
  }

  function handleChangeQuantity(id: number, change: number) {
    setItems(
      items
        .map((item) =>
          item.id === id ? { ...item, quantity: item.quantity + change } : item,
        )
        .filter((item) => item.quantity > 0),
    );
  }

  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <div className="card">
      {products.map((product) => (
        <button key={product.id} onClick={() => handleAdd(product)}>
          Add {product.name}
        </button>
      ))}

      {items.length === 0 ? (
        <p>Your cart is empty.</p>
      ) : (
        <ul>
          {items.map((item) => (
            <li key={item.id}>
              {item.name} × {item.quantity}{" "}
              <button
                onClick={() => handleChangeQuantity(item.id, -1)}
                aria-label={`One less ${item.name}`}
              >
                −
              </button>
              <button
                onClick={() => handleChangeQuantity(item.id, 1)}
                aria-label={`One more ${item.name}`}
              >
                +
              </button>
            </li>
          ))}
        </ul>
      )}

      <p>Total: ${total}</p>
    </div>
  );
}

export default Cart;
```

<LiveDemo name="l53-2/Cart" />

**Step by step:**

1. `handleAdd` checks whether the product is already in the cart. If it is, the quantity increases. Otherwise, a new item is added.
2. `handleChangeQuantity` uses `map` to create a new item for the matching id. The other items stay as they are.
3. `filter` then removes items whose quantity has reached 0.
4. `total` is calculated, not stored.

`(typeof products)[number]` is the type of one product (Lesson 41).

## How to design state well

| Principle | Example |
| --- | --- |
| **Group values that change together** | `{ x, y }` for a position |
| **Avoid contradictions** | One `status` instead of `isLoading` and `isError` |
| **Don't repeat data** | Store `selectedId`, not a copy of the selected product |
| **Don't store calculated values** | Calculate the total |
| **Keep it flat** | Deep nesting makes updates difficult |

The third principle prevents a common bug. **Original:**

```tsx
const [selected, setSelected] = useState<Product | null>(null);
```

If the product's price later changes in the list, `selected` still contains the old copy. **Improved:**

```tsx
const [selectedId, setSelectedId] = useState<number | null>(null);
const selected = products.find((product) => product.id === selectedId);
```

**The difference:** there is only one copy of the product, so it is always up to date.

If your state is deeply nested and you can't change that, the library **Immer** (`use-immer`) lets you write code that looks like mutation but creates a new object. Learn the normal way first.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `items.push(x); setItems(items)` | `setItems([...items, x])` |
| `items[0].done = true; setItems([...items])` | The array is new, but the item inside was changed. Use `map` with `{ ...item }`. |
| `setUser({ name })` loses the other properties | `setUser({ ...user, name })` |

## Exercises

**Exercise 1 (coding).** Write a list of tags. The user can add a tag from an input and remove a tag with a click. The same tag can't be added twice.

**Exercise 2.** Find the bug:

```tsx
function handleToggle(id: number) {
  const task = tasks.find((t) => t.id === id);
  if (task) {
    task.done = !task.done;
    setTasks([...tasks]);
  }
}
```

**Exercise 3 (coding).** State: `{ theme: "dark", notifications: { email: true, sms: false } }`. Write the update that switches `sms`.

## Solutions

**Exercise 1**

```tsx
// src/TagEditor.tsx
import { useState } from "react";

function TagEditor() {
  const [tags, setTags] = useState(["react"]);
  const [text, setText] = useState("");

  function handleAdd() {
    const tag = text.trim().toLowerCase();
    if (tag === "" || tags.includes(tag)) return;

    setTags([...tags, tag]);
    setText("");
  }

  return (
    <div>
      <label>
        New tag{" "}
        <input value={text} onChange={(event) => setText(event.target.value)} />
      </label>
      <button onClick={handleAdd}>Add</button>
      <p>
        {tags.map((tag) => (
          <button
            key={tag}
            onClick={() => setTags(tags.filter((t) => t !== tag))}
            aria-label={`Remove ${tag}`}
          >
            {tag} ✕
          </button>
        ))}
      </p>
    </div>
  );
}

export default TagEditor;
```

<LiveDemo name="l53-3/TagEditor" />

Every tag is unique, so it can be its own key.

**Exercise 2.** `task.done = !task.done` changes the old state directly. The screen may update, because the array is new, but the old state was destroyed. This causes bugs with optimized components and with "undo". Use `map`.

**Exercise 3**

```tsx
setSettings({
  ...settings,
  notifications: {
    ...settings.notifications,
    sms: !settings.notifications.sms,
  },
});
```

## Chapter 3 review

**Key takeaways**

- Pass a function to `onClick`. Don't call it.
- State is a snapshot. The setter asks for a new render.
- Use an updater function when the new state depends on the old one.
- Replace objects and arrays. Never change them.
- Calculate what you can, and store only the minimum.

**Terminology**

| Term | Meaning |
| --- | --- |
| Hook | A function starting with `use` that connects to React |
| Setter | The function that changes state |
| Updater function | `(current) => current + 1` |
| Batching | Several updates, one render |
| Derived data | Values calculated from state or props |

**Knowledge assessment**

1. Why does `console.log(count)` directly after `setCount` show the old value?
2. When is the initial value of `useState` used?
3. Two `<Counter />` components: do they share state?
4. Why is `selectedId` better than a copy of the selected object?

::: details Show the answers
1. `count` belongs to the current render. The new value comes with the next one.
2. Only in the first render.
3. No. Each has its own.
4. There is only one copy of the data, so it can't become outdated.
:::
