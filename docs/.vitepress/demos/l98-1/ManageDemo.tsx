import type { SubmitEvent } from "react";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import NetworkLog from "./NetworkLog";
import { productsQuery, useCreateProduct, useDeleteProduct } from "./products";
import type { Product } from "./products";

const queryClient = new QueryClient();

function NewProductForm() {
  const createMutation = useCreateProduct();

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    createMutation.mutate(
      { name: String(values.get("name")).trim(), price: Number(values.get("price")) },
      { onSuccess: () => form.reset() },
    );
  }

  return (
    <form onSubmit={handleSubmit}>
      <input name="name" aria-label="Name" placeholder="Name" />
      <input name="price" aria-label="Price" placeholder="Price" size={6} />
      <button disabled={createMutation.isPending}>
        {createMutation.isPending ? "Saving..." : "Add"}
      </button>
      {createMutation.isError && <p role="alert">{createMutation.error.message}</p>}
    </form>
  );
}

function ProductRow({ product }: { product: Product }) {
  const deleteMutation = useDeleteProduct();

  return (
    <li>
      {product.name}: €{product.price}{" "}
      <button
        aria-label={`Delete ${product.name}`}
        disabled={deleteMutation.isPending}
        onClick={() => deleteMutation.mutate(product.id)}
      >
        {deleteMutation.isPending ? "Deleting..." : "Delete"}
      </button>
      {deleteMutation.isError && <span role="alert"> {deleteMutation.error.message}</span>}
    </li>
  );
}

function ProductList() {
  const { data, isPending, isError } = useQuery(productsQuery);
  if (isPending) return <p>Loading...</p>;
  if (isError) return <p role="alert">The products could not be loaded.</p>;
  return (
    <ul>
      {data.map((product) => (
        <ProductRow key={product.id} product={product} />
      ))}
    </ul>
  );
}

function ManageDemo() {
  return (
    <QueryClientProvider client={queryClient}>
      <ProductList />
      <NewProductForm />
      <NetworkLog />
    </QueryClientProvider>
  );
}

export default ManageDemo;
