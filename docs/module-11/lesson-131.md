# Lesson 131: Dynamic forms

Module 11, Chapter 2. The goal is to build forms that grow and change while the user fills them in.

## Three situations

1. The user can **add rows**: positions of an invoice, guests, links.
2. A field appears **only sometimes**: the VAT number only for companies.
3. A value is **calculated** from others: the total.

The example is an invoice with all three.

```ts
// src/invoiceSchema.ts
import { z } from "zod";

const itemSchema = z.object({
  text: z.string().trim().min(1, "What is it?"),
  quantity: z.number("Number?").int().min(1, "At least 1"),
  price: z.number("Price?").positive("More than 0"),
});

const customerSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("private"),
    name: z.string().trim().min(1, "Please enter a name"),
  }),
  z.object({
    kind: z.literal("company"),
    name: z.string().trim().min(1, "Please enter the name of the company"),
    vatId: z.string().regex(/^[A-Z]{2}\w{6,12}$/, "For example DE123456789"),
  }),
]);

export const invoiceSchema = z.object({
  customer: customerSchema,
  items: z.array(itemSchema).min(1, "Please add at least one position"),
});

export type InvoiceInput = z.input<typeof invoiceSchema>;
export type InvoiceValues = z.output<typeof invoiceSchema>;
```

`discriminatedUnion` describes the rule exactly: a company has a `vatId`, and a private person doesn't. With one object and `vatId: z.string().optional()`, you would have to check it by hand.

```tsx
// src/InvoiceForm.tsx
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import type { Control } from "react-hook-form";
import { invoiceSchema } from "./invoiceSchema";
import type { InvoiceInput, InvoiceValues } from "./invoiceSchema";

const emptyItem = { text: "", quantity: 1, price: 0 };

function Total({ control }: { control: Control<InvoiceInput, unknown, InvoiceValues> }) {
  const items = useWatch({ control, name: "items" });
  const total = items.reduce(
    (sum, item) => sum + (item.quantity || 0) * (item.price || 0),
    0,
  );
  return <strong>Total: €{total.toFixed(2)}</strong>;
}

function InvoiceForm() {
  const [saved, setSaved] = useState<InvoiceValues | null>(null);
  const {
    register,
    control,
    handleSubmit,
    getFieldState,
    formState,
  } = useForm<InvoiceInput, unknown, InvoiceValues>({
    resolver: zodResolver(invoiceSchema),
    defaultValues: {
      customer: { kind: "private", name: "" },
      items: [emptyItem],
    },
  });
  const { fields, append, remove } = useFieldArray({ control, name: "items" });
  const kind = useWatch({ control, name: "customer.kind" });
  const { errors } = formState;
  const vatError = getFieldState("customer.vatId", formState).error;

  return (
    <form onSubmit={handleSubmit(setSaved)} noValidate>
      <fieldset>
        <legend>Customer</legend>
        <label>
          <input type="radio" value="private" {...register("customer.kind")} /> Private
        </label>{" "}
        <label>
          <input type="radio" value="company" {...register("customer.kind")} /> Company
        </label>
        <br />
        <label>
          Name <input {...register("customer.name")} />
        </label>
        <p className="error">{errors.customer?.name?.message}</p>
        {kind === "company" && (
          <>
            <label>
              VAT ID <input {...register("customer.vatId", { shouldUnregister: true })} />
            </label>
            <p className="error">{vatError?.message}</p>
          </>
        )}
      </fieldset>

      <fieldset>
        <legend>Positions</legend>
        {fields.map((field, index) => (
          <div key={field.id} className="card">
            <input
              aria-label={`Text of position ${index + 1}`}
              placeholder="Text"
              {...register(`items.${index}.text`)}
            />
            <input
              aria-label={`Quantity of position ${index + 1}`}
              type="number"
              style={{ width: 60 }}
              {...register(`items.${index}.quantity`, { valueAsNumber: true })}
            />
            <input
              aria-label={`Price of position ${index + 1}`}
              type="number"
              step="0.01"
              style={{ width: 90 }}
              {...register(`items.${index}.price`, { valueAsNumber: true })}
            />
            <button
              type="button"
              aria-label={`Remove position ${index + 1}`}
              onClick={() => remove(index)}
            >
              ✕
            </button>
            <p className="error">
              {errors.items?.[index]?.text?.message} {errors.items?.[index]?.quantity?.message}{" "}
              {errors.items?.[index]?.price?.message}
            </p>
          </div>
        ))}
        <button type="button" onClick={() => append(emptyItem)}>
          Add a position
        </button>
        <p className="error">{errors.items?.root?.message ?? errors.items?.message}</p>
        <Total control={control} />
      </fieldset>

      <button>Save the invoice</button>
      {saved && (
        <pre role="status" style={{ whiteSpace: "pre-wrap" }}>
          {JSON.stringify(saved, null, 2)}
        </pre>
      )}
    </form>
  );
}

export default InvoiceForm;
```

<LiveDemo name="l131-1/InvoiceForm" />

Change the customer to "Company", add a position, watch the total, and save. Then remove all positions and save again.

## 1. Rows: `useFieldArray`

| Part | Meaning |
| --- | --- |
| `fields` | The list for `map` |
| `append(item)` | Add at the end. The focus moves to the new row |
| `remove(index)` | Delete one |
| `move(from, to)`, `insert`, `replace` | More operations |

**Two rules:**

- `key={field.id}`, never `key={index}`. RHF creates this id. With the index, removing the first row would leave the wrong texts in the fields (Lesson 49). In version 8, `field.id` will be called `field.key`.
- `append` needs a **complete** object, not `append({})`.

The name of a field contains its position: `` `items.${index}.text` ``. TypeScript checks this path too.

If your data already has a field `id`, for example from a database, RHF would overwrite it in `fields`. Then use `keyName: "key"`.

## 2. Conditional fields: `useWatch`

`useWatch` reads a value and renders the component again when it changes:

```tsx
const kind = useWatch({ control, name: "customer.kind" });
```

You will often see `watch("customer.kind")` in other code. It does nearly the same, but it renders the **whole form**, and it doesn't work together with the React Compiler (Lesson 67). Use `useWatch`.

`shouldUnregister: true` removes the value when the field disappears. Without it, a forgotten VAT ID would stay in the data after the change to "Private". Here the schema would remove it anyway, but not every form has a schema.

`getFieldState("customer.vatId", formState).error` reads the error of one field by its path. For a field that exists only in **one** version of the union, `errors.customer.vatId` has no useful type.

## 3. Calculated values

The total is **not** a field. It is calculated for the screen, and the server calculates it again (Lesson 123).

`Total` is its own component, and that is important: `useWatch` for all items renders with each letter. Because it is inside `Total`, only this small component renders, and not the form.

`item.quantity || 0`: while the field is empty, the value is `NaN`. `||` replaces `NaN` with 0, and `??` wouldn't.

## Errors in arrays

```tsx
errors.items?.[2]?.text?.message // one field in the third row
errors.items?.root?.message      // the list itself: "at least one"
```

Some versions put the error of the list into `errors.items.message`, so the code above reads both.

## Fields that depend on each other

The city list should change with the country, and the old city must be deleted:

```tsx
<select
  {...register("country", {
    onChange: () => setValue("city", ""),
  })}
>
```

React to the **event**, not to the value. With `useEffect` and `useWatch`, the city would also be deleted when the form is loaded with existing data.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `key={index}` | `key={field.id}` |
| `<button>` without `type="button"` for "Add" | It would send the form |
| `useWatch` at the top of a large form | Move it into a small component |
| `useEffect` to copy one field into another | `onChange` in `register`, or calculate it |
| `watch()` without a name | It watches everything, and renders with each letter |

## Exercises

**Exercise 1.** Allow at most 5 positions. The button "Add a position" should be disabled then.

**Exercise 2.** Add a button "Copy" to each row, which adds the same row below it.

**Exercise 3.** Add a third kind of customer: `"authority"` with a field `reference` (required).

## Solutions

**Exercise 1.** `disabled={fields.length >= 5}`, and in the schema `.max(5)`. The schema is the real rule, and the button is only comfort.

**Exercise 2.** `fields` doesn't contain the current texts. Read them with `getValues`:

```tsx
const { insert } = useFieldArray({ control, name: "items" });
<button type="button" onClick={() => insert(index + 1, getValues(`items.${index}`))}>
  Copy
</button>
```

**Exercise 3.** In the schema:

```ts
z.object({
  kind: z.literal("authority"),
  name: z.string().trim().min(1, "Please enter a name"),
  reference: z.string().trim().min(1, "Please enter the reference"),
}),
```

In the form: one more radio button, and `{kind === "authority" && ...}` for the new field.
