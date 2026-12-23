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
