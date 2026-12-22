# Lesson 81: Advanced TypeScript patterns in React

Module 6, Chapter 4. The goal is to write component types that prevent wrong use.

## 1. Props that depend on each other

A button can be a normal button or a link. A link needs `href`, and a button needs `onClick`.

**Original:** everything is optional, so nonsense is allowed.

```tsx
type ActionProps = {
  label: string;
  href?: string;
  onClick?: () => void;
};

<Action label="Save" />; // Does nothing, but no error
```

**Improved:** a union.

```tsx
// src/Action.tsx
type LinkAction = { label: string; href: string; onClick?: never };
type ButtonAction = { label: string; onClick: () => void; href?: never };

type ActionProps = LinkAction | ButtonAction;

function Action(props: ActionProps) {
  if (props.href !== undefined) {
    return <a href={props.href}>{props.label}</a>;
  }
  return <button onClick={props.onClick}>{props.label}</button>;
}

export default Action;
```

```tsx
// src/ActionDemo.tsx
import { useState } from "react";
import Action from "./Action";

function ActionDemo() {
  const [count, setCount] = useState(0);

  return (
    <div>
      <Action label="To the React website" href="https://react.dev" />{" "}
      <Action label={`Clicked ${count} times`} onClick={() => setCount(count + 1)} />
    </div>
  );
}

export default ActionDemo;
```

<LiveDemo name="l81-1/ActionDemo" />

**The difference:** exactly one of the two must be sent. `onClick?: never` means: "This property must not be here." If somebody sends both or neither, TypeScript reports an error.

Notice that we don't destructure `props` in the parameter list. This way, the check of `props.href` narrows the whole object.

## 2. Generic components

You know `List<T>` from Lesson 40. A table shows how useful this becomes:

```tsx
// src/DataTable.tsx
import type { ReactNode } from "react";

export type Column<T> = {
  header: string;
  cell: (row: T) => ReactNode;
};

type DataTableProps<T> = {
  rows: T[];
  columns: Column<T>[];
  getKey: (row: T) => string | number;
  onRowClick?: (row: T) => void;
};

function DataTable<T>({ rows, columns, getKey, onRowClick }: DataTableProps<T>) {
  return (
    <table>
      <thead>
        <tr>
          {columns.map((column) => (
            <th key={column.header}>{column.header}</th>
          ))}
          {onRowClick && <th>Action</th>}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={getKey(row)}>
            {columns.map((column) => (
              <td key={column.header}>{column.cell(row)}</td>
            ))}
            {onRowClick && (
              <td>
                <button onClick={() => onRowClick(row)}>Choose</button>
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default DataTable;
```

```tsx
// src/TableDemo.tsx
import { useState } from "react";
import DataTable from "./DataTable";
import type { Column } from "./DataTable";

type Product = { id: number; name: string; price: number; stock: number };

const products: Product[] = [
  { id: 1, name: "Laptop", price: 900, stock: 4 },
  { id: 2, name: "Mouse", price: 20, stock: 0 },
];

const columns: Column<Product>[] = [
  { header: "Name", cell: (product) => <strong>{product.name}</strong> },
  { header: "Price", cell: (product) => `$${product.price}` },
  { header: "Stock", cell: (product) => (product.stock > 0 ? product.stock : "Sold out") },
];

function TableDemo() {
  const [chosen, setChosen] = useState<Product | null>(null);

  return (
    <div>
      <DataTable
        rows={products}
        columns={columns}
        getKey={(product) => product.id}
        onRowClick={setChosen}
      />
      <p>{chosen ? `You chose: ${chosen.name}` : "Choose a product."}</p>
    </div>
  );
}

export default TableDemo;
```

<LiveDemo name="l81-2/TableDemo" />

The table knows nothing about products, but `product.name` is fully checked. `onRowClick={setChosen}` works, because the row type and the state type match.

## 3. Types from data

Write information once, and derive the types (Lessons 34 and 41):

```tsx
// src/StatusBadge.tsx
const STATUS = {
  new: { label: "New", icon: "🆕" },
  paid: { label: "Paid", icon: "💳" },
  shipped: { label: "Shipped", icon: "🚚" },
} as const satisfies Record<string, { label: string; icon: string }>;

export type Status = keyof typeof STATUS;

function StatusBadge({ status }: { status: Status }) {
  const { label, icon } = STATUS[status];
  return (
    <span className="card">
      {icon} {label}
    </span>
  );
}

export default StatusBadge;
```

- `as const` keeps the exact values.
- `satisfies` checks that each entry has a label and an icon.
- `Status` is `"new" | "paid" | "shipped"`. A new entry in `STATUS` extends the type automatically.

## 4. Props of other components

```tsx
import type { ComponentProps } from "react";
import Button from "./Button";

type ButtonProps = ComponentProps<typeof Button>;
type SaveButtonProps = Omit<ComponentProps<typeof Button>, "children" | "type">;

function SaveButton(props: SaveButtonProps) {
  return (
    <Button type="submit" {...props}>
      Save
    </Button>
  );
}
```

You don't need access to the original type. This also works for components from libraries.

## 5. A component that can be different elements

Sometimes a text should be a `<p>`, sometimes an `<h1>`:

```tsx
// src/Text.tsx
import type { ComponentPropsWithoutRef, ElementType } from "react";

type TextProps<E extends ElementType> = {
  as?: E;
  size?: "small" | "large";
} & Omit<ComponentPropsWithoutRef<E>, "as" | "size">;

function Text<E extends ElementType = "p">({ as, size = "small", ...rest }: TextProps<E>) {
  const Component: ElementType = as ?? "p";
  return <Component style={{ fontSize: size === "large" ? "1.5rem" : "1rem" }} {...rest} />;
}

export default Text;
```

```tsx
// src/TextDemo.tsx
import Text from "./Text";

function TextDemo() {
  return (
    <div>
      <Text as="h3" size="large">
        A heading
      </Text>
      <Text>A normal paragraph</Text>
      <Text as="a" href="https://react.dev">
        A link with href
      </Text>
    </div>
  );
}

export default TextDemo;
```

<LiveDemo name="l81-3/TextDemo" />

This is a **polymorphic component**. With `as="a"`, TypeScript allows `href`. With `as="h3"`, it doesn't.

The types are difficult to read, and error messages become long. **Use this only in a component library.** In an app, two small components, `Heading` and `Text`, are usually better.

## 6. Useful types from React

| Type | Meaning |
| --- | --- |
| `ReactNode` | Everything that React can show |
| `ComponentProps<"input">` | All props of an element or a component |
| `ComponentType<Props>` | A component with these props |
| `CSSProperties` | The object for `style` |
| `Dispatch<SetStateAction<T>>` | The type of a state setter |
| `RefObject<HTMLDivElement \| null>` | The type of a ref |

**A tip about setters:** don't write `setCount: Dispatch<SetStateAction<number>>` as a prop. Write `onCountChange: (count: number) => void`. The child then doesn't know that the parent uses `useState`, and you can change it later.

## How far should you go?

A type should help the next person. If you need ten minutes to understand it, it probably doesn't.

| Good | Too much |
| --- | --- |
| It prevents real mistakes | It proves things that nobody gets wrong |
| Error messages stay readable | Errors with 30 lines |
| You can explain it in a sentence | Three nested conditional types |

## Common mistakes

| Mistake | Fix |
| --- | --- |
| Destructuring a union in the parameters, then checking one property | Keep `props`, or check the discriminant that you destructured together with the rest |
| `any` because generics are difficult | Start with a concrete type, then replace it step by step |
| Clever types for a component that is used once | Keep it simple |

## Exercises

**Exercise 1 (coding).** Write the type of an `Avatar` that has **either** `imageUrl` and `alt` **or** `initials`.

**Exercise 2 (coding).** Write the props of a `Modal`: if `isClosable` is `true`, then `onClose` is required. Otherwise it must not be sent.

## Solutions

**Exercise 1**

```tsx
// src/Avatar.tsx
type AvatarProps =
  | { imageUrl: string; alt: string; initials?: never }
  | { initials: string; imageUrl?: never; alt?: never };

function Avatar(props: AvatarProps) {
  if (props.imageUrl !== undefined) {
    return <img src={props.imageUrl} alt={props.alt} width={40} height={40} />;
  }
  return <span className="card">{props.initials}</span>;
}

export default Avatar;
```

An image without `alt` is now an error. The type also improves accessibility.

**Exercise 2**

```tsx
type ModalProps = { title: string } & (
  | { isClosable: true; onClose: () => void }
  | { isClosable?: false; onClose?: never }
);
```

Shared properties come first, and the union follows with `&`.
