# Lesson 75: Portals and dialogs

Module 6, Chapter 2. The goal is to show content above the page: dialogs, tooltips and messages.

## What problem do portals solve?

A dialog should cover the whole page. But if it is deep inside a small box, the CSS of the parents can disturb it:

- `overflow: hidden` on a parent cuts it off.
- A `z-index` on a parent can keep it behind other elements.

A **portal** puts the HTML of a component into another place in the page, while the component stays where it is in the React tree.

```tsx
createPortal(children, domElement)
```

Think of a video call. You sit in your room (the React tree), but your picture appears in another place (the DOM).

## Example: a message at the edge of the page

```tsx
// src/PortalDemo.tsx
import { useState } from "react";
import { createPortal } from "react-dom";

function PortalDemo() {
  const [isVisible, setIsVisible] = useState(false);
  const [clicks, setClicks] = useState(0);

  return (
    <div
      className="card"
      style={{ overflow: "hidden", height: 90 }}
      onClick={() => setClicks(clicks + 1)}
    >
      <button onClick={() => setIsVisible(!isVisible)}>
        {isVisible ? "Hide" : "Show"} the message
      </button>
      <p>Clicks that arrived in this box: {clicks}</p>

      {isVisible &&
        createPortal(
          <button
            type="button"
            style={{
              position: "fixed",
              right: 16,
              bottom: 16,
              zIndex: 1000,
              padding: "12px 16px",
              borderRadius: 8,
              border: 0,
              background: "#1f2937",
              color: "white",
            }}
          >
            I am outside the box. Click me!
          </button>,
          document.body,
        )}
    </div>
  );
}

export default PortalDemo;
```

<LiveDemo name="l75-1/PortalDemo" />

Show the message. It appears in the corner of the window, although the box has `overflow: hidden`. Then click on it. **The counter in the box goes up.**

This is the special thing about portals: events travel through the **React tree**, not through the HTML. Context works through a portal too.

## Dialogs: use the browser's `<dialog>`

For dialogs, you often don't need a portal any more. The HTML element `<dialog>` solves the difficult parts itself:

| Problem | `<dialog>` with `showModal()` |
| --- | --- |
| Must be above everything | Yes, always, without `z-index` |
| The page behind must not be usable | Yes |
| Escape closes it | Yes |
| The focus moves into the dialog and back | Yes |
| Screen readers announce it | Yes |

```tsx
// src/Dialog.tsx
import { useEffect, useId, useRef } from "react";
import type { ReactNode } from "react";

type DialogProps = {
  isOpen: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
};

function Dialog({ isOpen, title, onClose, children }: DialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog === null) return;

    if (isOpen && !dialog.open) dialog.showModal();
    if (!isOpen && dialog.open) dialog.close();
  }, [isOpen]);

  return (
    <dialog ref={dialogRef} aria-labelledby={titleId} onClose={onClose}>
      <h3 id={titleId}>{title}</h3>
      {children}
    </dialog>
  );
}

export default Dialog;
```

```tsx
// src/DialogDemo.tsx
import { useState } from "react";
import Dialog from "./Dialog";

function DialogDemo() {
  const [isOpen, setIsOpen] = useState(false);
  const [products, setProducts] = useState(["Laptop", "Mouse"]);

  function handleDelete() {
    setProducts(products.slice(0, -1));
    setIsOpen(false);
  }

  return (
    <div>
      <p>Products: {products.join(", ") || "none"}</p>
      <button onClick={() => setIsOpen(true)} disabled={products.length === 0}>
        Delete the last product
      </button>

      <Dialog isOpen={isOpen} title="Delete product?" onClose={() => setIsOpen(false)}>
        <p>You can't undo this.</p>
        <button onClick={() => setIsOpen(false)}>Cancel</button>
        <button onClick={handleDelete}>Delete</button>
      </Dialog>
    </div>
  );
}

export default DialogDemo;
```

<LiveDemo name="l75-2/DialogDemo" />

**How it works:**

1. The dialog opens with the method `showModal()`. That is an action on an HTML element, so we need a **ref**.
2. React describes the state (`isOpen`), and the browser needs a command. An **effect** connects the two. This is a correct effect, because the dialog of the browser is outside React's control.
3. `onClose` runs when the user presses Escape. Without it, `isOpen` would stay `true` although the dialog is closed.
4. `aria-labelledby` gives the dialog a name for screen readers.

You see here four topics of the last module together: ref, effect, `useId` and `children`.

## When do you still need a portal?

- Tooltips and dropdown menus that must not be cut off.
- Messages in the corner of the page (we build them in Lesson 82).
- A map or another library that gives you an empty element, into which you want to put React content.

The newer `popover` attribute of HTML covers many of these cases without React.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| Building your own dialog from `<div>` elements | Focus and keyboard are difficult to get right. Use `<dialog>` or a library. |
| `<dialog open>` instead of `showModal()` | The page behind stays usable, and Escape doesn't work |
| Forgetting `onClose` | After Escape, the dialog can't be opened again |
| Wondering why a parent gets clicks from a portal | Events follow the React tree |

## Exercises

**Exercise 1.** A tooltip in a table is cut off at the edge of the table. Why, and what helps?

**Exercise 2 (coding).** Close the dialog with a click on the dark area around it. Hint: a click there has the `<dialog>` itself as its `target`.

## Solutions

**Exercise 1.** The table, or an element around it, has `overflow: hidden` or `auto`. A portal into `document.body` puts the tooltip outside.

**Exercise 2**

```tsx
<dialog
  ref={dialogRef}
  onClose={onClose}
  onClick={(event) => {
    if (event.target === event.currentTarget) onClose();
  }}
>
```

A click on the content has another `target`, such as a button. For this to work well, the `<dialog>` should have no padding, and an inner `<div>` should have it instead.
