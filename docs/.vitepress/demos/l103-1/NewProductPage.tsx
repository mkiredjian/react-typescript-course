import type { SubmitEvent } from "react";
import { useNavigate } from "react-router";
import { ApiError } from "./http";
import { useCreateProduct } from "./products";

function NewProductPage() {
  const navigate = useNavigate();
  const createMutation = useCreateProduct();
  const error = createMutation.error;
  const fieldErrors = error instanceof ApiError ? error.fieldErrors : {};

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    createMutation.mutate(
      { name: String(values.get("name")).trim(), price: Number(values.get("price")) },
      { onSuccess: (product) => navigate(`/products/${product.id}`, { replace: true }) },
    );
  }

  return (
    <form onSubmit={handleSubmit}>
      <h3>New product</h3>
      <label>
        Name <input name="name" aria-describedby="name-error" />
      </label>
      <p className="error" id="name-error">
        {fieldErrors.name}
      </p>
      <label>
        Price <input name="price" inputMode="decimal" aria-describedby="price-error" />
      </label>
      <p className="error" id="price-error">
        {fieldErrors.price}
      </p>
      <button disabled={createMutation.isPending}>
        {createMutation.isPending ? "Saving..." : "Save"}
      </button>
      {error && (
        <p role="alert">
          {error instanceof ApiError ? error.message : "No connection. Please try again."}
        </p>
      )}
    </form>
  );
}

export default NewProductPage;
