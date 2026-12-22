import { useState } from "react";
import type { SubmitEvent } from "react";
import { ApiError } from "./http";
import { createProduct } from "./api";
import type { Product } from "./api";

function NewProductForm({ onCreated }: { onCreated: (product: Product) => void }) {
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;

    setIsSaving(true);
    setError(null);
    try {
      const product = await createProduct({ name: name.trim(), price: Number(price) });
      onCreated(product);
      setName("");
      setPrice("");
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught
          : new ApiError(0, "No connection. Your input was not lost, please try again."),
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <label>
        Name <input value={name} onChange={(event) => setName(event.target.value)} />
      </label>
      <p className="error">{error?.fieldErrors.name}</p>
      <label>
        Price{" "}
        <input
          inputMode="decimal"
          value={price}
          onChange={(event) => setPrice(event.target.value)}
        />
      </label>
      <p className="error">{error?.fieldErrors.price}</p>
      <button disabled={isSaving}>{isSaving ? "Saving..." : "Add product"}</button>
      {error && <p role="alert">{error.message}</p>}
    </form>
  );
}

export default NewProductForm;
