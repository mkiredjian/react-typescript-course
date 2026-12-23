# Lesson 154: SOLID in React

Module 13, Chapter 2. The goal is to use the five principles that you know from Java, where they make sense in React.

SOLID was written for classes. React has functions and components. But the thought behind it is the same: **a change should be possible in one place, without fear.**

| | Principle | In React |
| --- | --- | --- |
| **S** | Single responsibility | One reason to change |
| **O** | Open/closed | Extend with `children` and props, not with new `if`s |
| **L** | Liskov substitution | `<MyButton>` behaves like a `<button>` |
| **I** | Interface segregation | Only the props that are needed |
| **D** | Dependency inversion | Depend on a function, not on a concrete service |

## S: one reason to change

"A component should do one thing" is too vague. A better question is: **who could want a change here?**

```tsx
// ❌ Three people can want a change in this file
function OrderPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  useEffect(() => { fetch("/api/orders")... }, []);              // the backend team
  const total = orders.reduce((sum, o) => sum + o.price * 1.2, 0); // the accountant
  return <table className="striped">...</table>;                  // the designer
}

// ✅ Each of them has their own place
function OrderPage() {
  const { data: orders = [] } = useOrders();                       // useOrders.ts
  return <OrderTable orders={orders} total={calculateTotal(orders)} />;
}
```

`calculateTotal` is in `order.ts`, and the table in `OrderTable.tsx`. If the tax changes, you open one small file without React in it.

## O: extend without changing

The dialog of a team grows like this: `showIcon`, `showFooter`, `isWide`, `secondButtonText`... Each wish changes the component, and each change can break the others.

```tsx
// src/Notice.tsx
import type { ReactNode } from "react";

type Props = {
  title: string;
  children: ReactNode;
  icon?: ReactNode;
  actions?: ReactNode;
};

/** Knows the arrangement. The content comes from outside. */
function Notice({ title, children, icon, actions }: Props) {
  return (
    <section className="card" aria-label={title}>
      <h4>
        {icon} {title}
      </h4>
      {children}
      {actions && <p>{actions}</p>}
    </section>
  );
}

export default Notice;
```

Now somebody can add a video, a form or three buttons, **without touching `Notice.tsx`**. This is composition (Lesson 47). In Java, you would perhaps use an abstract class. In React, `children` is almost always enough.

The same with data. An object instead of a growing `switch`:

```ts
// src/payments.ts
export type PaymentMethod = {
  label: string;
  /** Fee in cents */
  getFee: (amount: number) => number;
};

export const paymentMethods = {
  invoice: { label: "Invoice", getFee: () => 0 },
  card: { label: "Credit card", getFee: (amount) => Math.round(amount * 0.015) },
  cash: { label: "Cash on delivery", getFee: () => 490 },
} as const satisfies Record<string, PaymentMethod>;

export type PaymentId = keyof typeof paymentMethods;
export const paymentIds = Object.keys(paymentMethods) as PaymentId[];
```

A new method is **one new line**. The list in the form, the calculation and the type `PaymentId` know it immediately. This is the strategy pattern, only without five classes.

## L: a replacement must behave the same

If your component replaces a `<button>`, it must do everything that a button does:

```tsx
// src/IconButton.tsx
import type { ComponentProps, ReactNode } from "react";

type Props = Omit<ComponentProps<"button">, "children" | "aria-label"> & {
  label: string;
  icon: ReactNode;
};

function IconButton({ label, icon, type = "button", ...rest }: Props) {
  return (
    <button type={type} aria-label={label} title={label} {...rest}>
      {icon}
    </button>
  );
}

export default IconButton;
```

- `...rest` passes on `disabled`, `onFocus`, `ref` and everything else.
- A user of this component is not surprised. A wrapper that silently swallows `disabled` would break this principle.
- `label` is **required**. So nobody can forget the name for screen readers.

## I: only the props that are needed

```tsx
// ❌ Needs a whole user, but shows two values
<Avatar user={user} />

// ✅ Works for users, teams, companies and in every test
<Avatar name={user.name} imageUrl={user.imageUrl} />
```

With the first version, a test needs a complete user with address and birthday. And `Avatar` renders again if the email changes.

But don't overdo it: if a component really shows a product, `product={product}` is better than twelve single props. The question is: "Does it need the **thing**, or only two values of it?"

For contexts, this principle is especially useful. A context with user, theme and cart lets all components render for each change. Three small ones are better (Lesson 65).

## D: depend on an agreement

A component that creates its own service can only work with this one:

```tsx
// src/Feedback.tsx
import { useState } from "react";
import type { SubmitEvent } from "react";

/** The agreement: somebody who can send a text. */
export type SendFeedback = (text: string) => Promise<void>;

function Feedback({ onSend }: { onSend: SendFeedback }) {
  const [status, setStatus] = useState<"open" | "sending" | "sent" | "failed">("open");

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = String(new FormData(event.currentTarget).get("text"));
    setStatus("sending");
    try {
      await onSend(text);
      setStatus("sent");
    } catch {
      setStatus("failed");
    }
  }

  if (status === "sent") return <p role="status">Thank you for your feedback!</p>;

  return (
    <form onSubmit={handleSubmit}>
      <label>
        Your feedback <input name="text" required />
      </label>
      <button disabled={status === "sending"}>Send</button>
      {status === "failed" && <p role="alert">This didn't work. Your text is still here.</p>}
    </form>
  );
}

export default Feedback;
```

`Feedback` doesn't know `fetch`, no address and no token. In the app, it receives a function that sends a request. In a test or a demo, it receives another one. This is dependency injection, with a prop instead of `@Autowired`.

If many components need the same service, put it into a **context**. The provider decides about the real implementation:

```tsx
const ApiContext = createContext<Api | null>(null);

<ApiContext value={realApi}><App /></ApiContext>   // main.tsx
<ApiContext value={fakeApi}><App /></ApiContext>   // Test or Storybook
```

You don't need this for every request. With MSW (Lesson 138), you can replace the network in tests, without changing the code. Use a prop or context if there really are **two** implementations, or if a component should be usable in several apps.

## All together

```tsx
// src/SolidDemo.tsx
import { useState } from "react";
import Feedback from "./Feedback";
import IconButton from "./IconButton";
import Notice from "./Notice";
import { paymentIds, paymentMethods } from "./payments";
import type { PaymentId } from "./payments";

const AMOUNT = 12000;
const formatMoney = (cents: number) => `€${(cents / 100).toFixed(2)}`;
const wait = () => new Promise<void>((resolve) => setTimeout(resolve, 400));

function SolidDemo() {
  const [paymentId, setPaymentId] = useState<PaymentId>("invoice");
  const [isOpen, setIsOpen] = useState(true);
  const [works, setWorks] = useState(false);
  const fee = paymentMethods[paymentId].getFee(AMOUNT);

  async function sendFeedback() {
    await wait();
    if (!works) throw new Error("No connection");
  }

  return (
    <>
      <fieldset>
        <legend>Payment for {formatMoney(AMOUNT)}</legend>
        {paymentIds.map((id) => (
          <label key={id} style={{ marginRight: 12 }}>
            <input
              type="radio"
              name="payment"
              checked={id === paymentId}
              onChange={() => setPaymentId(id)}
            />{" "}
            {paymentMethods[id].label}
          </label>
        ))}
        <p>
          Fee: {formatMoney(fee)}, total: {formatMoney(AMOUNT + fee)}
        </p>
      </fieldset>
      {isOpen && (
        <Notice
          title="Tell us your opinion"
          icon="💬"
          actions={<IconButton label="Close" icon="✕" onClick={() => setIsOpen(false)} />}
        >
          <Feedback onSend={sendFeedback} />
          <label>
            <input
              type="checkbox"
              checked={works}
              onChange={(event) => setWorks(event.target.checked)}
            />{" "}
            The server works
          </label>
        </Notice>
      )}
    </>
  );
}

export default SolidDemo;
```

<LiveDemo name="l154-1/SolidDemo" />

```tsx
// src/solid.test.tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import Feedback from "./Feedback";
import IconButton from "./IconButton";
import { paymentMethods } from "./payments";

it("calculates the fees", () => {
  expect(paymentMethods.card.getFee(12000)).toBe(180);
  expect(paymentMethods.cash.getFee()).toBe(490);
});

it("L: behaves like a real button", async () => {
  const onClick = vi.fn();
  render(<IconButton label="Close" icon="x" disabled onClick={onClick} />);
  await userEvent.click(screen.getByRole("button", { name: "Close" }));

  expect(onClick).not.toHaveBeenCalled();
});

it("D: works with any sender, and keeps the text after an error", async () => {
  const user = userEvent.setup();
  const onSend = vi.fn().mockRejectedValueOnce(new Error()).mockResolvedValueOnce(undefined);
  render(<Feedback onSend={onSend} />);

  await user.type(screen.getByRole("textbox"), "Great!");
  await user.click(screen.getByRole("button", { name: "Send" }));
  expect(await screen.findByRole("alert")).toBeVisible();
  expect(screen.getByRole("textbox")).toHaveValue("Great!");

  await user.click(screen.getByRole("button", { name: "Send" }));
  expect(await screen.findByRole("status")).toBeVisible();
  expect(onSend).toHaveBeenLastCalledWith("Great!");
});
```

## Too much of a good thing

Java developers like to build for the future. In React, be careful with it:

- An interface with exactly one implementation helps nobody.
- `ButtonFactory`, `AbstractPage` and `BaseComponent` aren't used in React. There is no inheritance between components.
- A context for a value that is needed two levels below is more complicated than a prop.

**YAGNI**: "You aren't gonna need it." Write the simple version. When the second case really comes, you know what it looks like, and then you change the code. With tests, this is not dangerous.

## Common mistakes

| Mistake | Better |
| --- | --- |
| A component with 15 boolean props | `children`, or two components |
| Splitting because of the number of lines | Splitting because of the reasons to change |
| `...rest` on an element, and `className` is lost | Combine it (Lesson 57) |
| Every service through a context | An `import` is fine if there is only one |

## Exercises

**Exercise 1.** Which principle is broken?

- a) `<TextInput>` ignores the prop `maxLength`.
- b) For each new type of message, a new `case` is added to `Message.tsx`.
- c) `<PriceTag product={product} />` reads only `product.price`.

**Exercise 2.** Add "PayPal" with a fee of 2.5% plus 35 cents. How many files do you change?

**Exercise 3.** Your `ProductPage` loads data, sorts it, writes to `localStorage`, and has 300 lines. Name the parts that you would take out, and who could want a change there.

## Solutions

**Exercise 1.** a) L. b) O. c) I.

**Exercise 2.** One: `paypal: { label: "PayPal", getFee: (amount) => Math.round(amount * 0.025) + 35 }` in `payments.ts`.

**Exercise 3.** For example `useProducts` (backend team), `sortProducts` (product management), `useStoredState` (technical, reusable), and `ProductTable` (design).
