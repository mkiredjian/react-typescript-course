# Lesson 56: Lifting state up and component communication

Module 4, Chapter 5. The goal is to share data between components.

## The problem

Two components need the same data. For example, a search field and a result list. Each component has its own private state, so the list can't see the text in the field.

## The solution: lift the state up

**Move the state to the closest common parent.** The parent sends the value down with props, and it sends a function to change it.

```text
Before:                     After:

  App                         App  ← search lives here
 /   \                       /   \
Field List           value, │     │ search
 ↑                 onChange ▼     ▼
search                   Field   List
```

## A simple example

```tsx
// src/SearchField.tsx
type SearchFieldProps = {
  value: string;
  onChange: (value: string) => void;
};

function SearchField({ value, onChange }: SearchFieldProps) {
  return (
    <label>
      Search{" "}
      <input value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

export default SearchField;
```

```tsx
// src/ProductList.tsx
type ProductListProps = {
  products: string[];
};

function ProductList({ products }: ProductListProps) {
  if (products.length === 0) return <p>Nothing found.</p>;

  return (
    <ul>
      {products.map((name) => (
        <li key={name}>{name}</li>
      ))}
    </ul>
  );
}

export default ProductList;
```

```tsx
// src/App.tsx
import { useState } from "react";
import ProductList from "./ProductList";
import SearchField from "./SearchField";

const allProducts = ["Laptop", "Mouse", "Desk", "Desk lamp"];

function App() {
  const [search, setSearch] = useState("");

  const visibleProducts = allProducts.filter((name) =>
    name.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <main>
      <SearchField value={search} onChange={setSearch} />
      <p>
        {visibleProducts.length} of {allProducts.length} products
      </p>
      <ProductList products={visibleProducts} />
    </main>
  );
}

export default App;
```

<LiveDemo name="l56-1/App" />

**What to notice:**

- `App` owns the state. This is called the **single source of truth**: there is exactly one place for each piece of data.
- `SearchField` has no state. It shows `value` and reports changes with `onChange`.
- `onChange={setSearch}` works directly, because `setSearch` accepts a text.
- `ProductList` doesn't know that a search exists. It only shows what it receives, so you can use it anywhere.

## The four directions of communication

| Direction | How |
| --- | --- |
| Parent → child | Props |
| Child → parent | The parent sends a function, and the child calls it |
| Sibling → sibling | Through the common parent |
| Far apart in the tree | Context or a state library (Modules 5 and 9) |

A child can't change the state of its parent directly. It can only ask, by calling a function.

## A realistic example: master and detail

```tsx
// src/ContactApp.tsx
import { useState } from "react";

type Contact = { id: number; name: string; phone: string };

type ContactListProps = {
  contacts: Contact[];
  selectedId: number | null;
  onSelect: (id: number) => void;
};

function ContactList({ contacts, selectedId, onSelect }: ContactListProps) {
  return (
    <div>
      {contacts.map((contact) => (
        <button
          key={contact.id}
          onClick={() => onSelect(contact.id)}
          aria-pressed={contact.id === selectedId}
        >
          {contact.name}
        </button>
      ))}
    </div>
  );
}

type ContactEditorProps = {
  contact: Contact;
  onSave: (contact: Contact) => void;
};

function ContactEditor({ contact, onSave }: ContactEditorProps) {
  const [phone, setPhone] = useState(contact.phone);

  return (
    <div className="card">
      <h4>{contact.name}</h4>
      <label>
        Phone{" "}
        <input value={phone} onChange={(event) => setPhone(event.target.value)} />
      </label>
      <button onClick={() => onSave({ ...contact, phone })}>Save</button>
      <p>Saved number: {contact.phone}</p>
    </div>
  );
}

function ContactApp() {
  const [contacts, setContacts] = useState<Contact[]>([
    { id: 1, name: "Anna", phone: "111" },
    { id: 2, name: "Ben", phone: "222" },
  ]);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const selected = contacts.find((contact) => contact.id === selectedId);

  function handleSave(updated: Contact) {
    setContacts(
      contacts.map((contact) => (contact.id === updated.id ? updated : contact)),
    );
  }

  return (
    <div>
      <ContactList contacts={contacts} selectedId={selectedId} onSelect={setSelectedId} />
      {selected === undefined ? (
        <p>Choose a contact.</p>
      ) : (
        <ContactEditor key={selected.id} contact={selected} onSave={handleSave} />
      )}
    </div>
  );
}

export default ContactApp;
```

<LiveDemo name="l56-2/ContactApp" />

**Three important ideas:**

1. **`ContactApp` owns the contacts and the selection**, because both children need them.
2. **`ContactEditor` has its own state** for the text while the user types. Nobody else needs unfinished text, so it stays there. Only "Save" sends it up.
3. **`key={selected.id}` resets the editor.** Without it, React would keep the same `ContactEditor` when you switch from Anna to Ben. Its state would survive, so you would see Anna's number for Ben. A new key means "this is a different component, start again".

The third point is worth remembering. It is the clean solution whenever state must start again for a new object.

## Where should state live?

1. Find every component that **uses** the state.
2. Find their closest common parent.
3. Put it there, and **not higher**.

If only one component needs it, keep it inside that component. State that lives too high causes extra renders and makes components harder to reuse.

## Prop drilling

If data must travel through many levels, each component in between has to pass it on, although it doesn't use it. This is called **prop drilling**:

```text
App → Page → Sidebar → Menu → UserName
```

Two or three levels are normal and easy to follow. For more, try these solutions in this order:

1. **Composition:** send finished JSX as `children`, so the middle components don't need the data.
2. **Context:** for data that many components need, such as the logged-in user (Module 5).
3. **A state library** (Module 9).

## Common mistakes

| Mistake | Fix |
| --- | --- |
| Copying a prop into state: `useState(props.value)` | The copy doesn't follow later changes. Use the prop directly, or a `key` as above. |
| The same data in two components | Lift it up |
| Everything in `App` from the beginning | Start low and lift only when needed |

## Exercises

**Exercise 1 (coding).** Build an **accordion**: three sections, and only one can be open at a time.

**Exercise 2.** Where should each state live: the text of a comment that is being written, the logged-in user, the number in the cart icon, whether a tooltip is visible?

**Exercise 3 (coding).** Two inputs, Celsius and Fahrenheit. When one changes, the other must follow. Think first: how many pieces of state do you need?

## Solutions

**Exercise 1**

```tsx
// src/Accordion.tsx
import { useState } from "react";
import type { ReactNode } from "react";

type PanelProps = {
  title: string;
  isOpen: boolean;
  onToggle: () => void;
  children: ReactNode;
};

function Panel({ title, isOpen, onToggle, children }: PanelProps) {
  return (
    <section>
      <button onClick={onToggle} aria-expanded={isOpen}>
        {isOpen ? "▼" : "▶"} {title}
      </button>
      {isOpen && <p>{children}</p>}
    </section>
  );
}

const sections = [
  { id: "delivery", title: "Delivery", text: "Two to four days." },
  { id: "returns", title: "Returns", text: "Within 30 days." },
  { id: "payment", title: "Payment", text: "Card or transfer." },
];

function Accordion() {
  const [openId, setOpenId] = useState<string | null>("delivery");

  return (
    <div>
      {sections.map((section) => (
        <Panel
          key={section.id}
          title={section.title}
          isOpen={openId === section.id}
          onToggle={() => setOpenId(openId === section.id ? null : section.id)}
        >
          {section.text}
        </Panel>
      ))}
    </div>
  );
}

export default Accordion;
```

<LiveDemo name="l56-3/Accordion" />

If each panel had its own `isOpen`, several could be open at once. One `openId` in the parent makes that impossible.

**Exercise 2.** The comment text: in the comment form. The logged-in user: high in the tree, usually in a context. The number in the cart icon: nowhere, because it is calculated from the cart. The tooltip: in the tooltip component.

**Exercise 3**

```tsx
// src/TemperatureSync.tsx
import { useState } from "react";

type Unit = "celsius" | "fahrenheit";

const convert = (text: string, to: Unit): string => {
  if (text.trim() === "" || Number.isNaN(Number(text))) return "";
  const value = Number(text);
  const result = to === "celsius" ? ((value - 32) * 5) / 9 : (value * 9) / 5 + 32;
  return String(Math.round(result * 10) / 10);
};

function TemperatureSync() {
  const [text, setText] = useState("20");
  const [unit, setUnit] = useState<Unit>("celsius");

  const celsius = unit === "celsius" ? text : convert(text, "celsius");
  const fahrenheit = unit === "fahrenheit" ? text : convert(text, "fahrenheit");

  function handleChange(newText: string, newUnit: Unit) {
    setText(newText);
    setUnit(newUnit);
  }

  return (
    <div>
      <label>
        Celsius{" "}
        <input value={celsius} onChange={(e) => handleChange(e.target.value, "celsius")} />
      </label>{" "}
      <label>
        Fahrenheit{" "}
        <input
          value={fahrenheit}
          onChange={(e) => handleChange(e.target.value, "fahrenheit")}
        />
      </label>
    </div>
  );
}

export default TemperatureSync;
```

<LiveDemo name="l56-4/TemperatureSync" />

We store what the user typed and in which field. The other value is calculated. With two separate states, they could contradict each other.
