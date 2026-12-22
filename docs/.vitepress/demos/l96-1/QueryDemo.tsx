import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import NetworkLog from "./NetworkLog";
import { useProducts } from "./useProducts";

const queryClient = new QueryClient();

function ProductList() {
  const { data, isPending, isError, error, isFetching, refetch } = useProducts();

  if (isPending) return <p>Loading products...</p>;
  if (isError) return <p role="alert">{error.message}</p>;

  return (
    <>
      <ul>
        {data.map((product) => (
          <li key={product.id}>
            {product.name}: €{product.price}
          </li>
        ))}
      </ul>
      <button onClick={() => refetch()}>Refresh</button> {isFetching && "Checking..."}
    </>
  );
}

function ProductCount() {
  const { data } = useProducts();
  return <p>Number of products: {data?.length ?? "..."}</p>;
}

function QueryDemo() {
  const [isOpen, setIsOpen] = useState(true);

  return (
    <QueryClientProvider client={queryClient}>
      <ProductCount />
      <button onClick={() => setIsOpen(!isOpen)}>{isOpen ? "Hide" : "Show"} the list</button>
      {isOpen && <ProductList />}
      <NetworkLog />
    </QueryClientProvider>
  );
}

export default QueryDemo;
