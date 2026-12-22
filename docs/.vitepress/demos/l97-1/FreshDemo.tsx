import { useState } from "react";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import NetworkLog from "./NetworkLog";
import { productQuery } from "./queries";

const queryClient = new QueryClient();

function ProductDetails({ id, staleTime }: { id: number; staleTime: number }) {
  const { data, isPending, isError, isFetching } = useQuery(productQuery(id, staleTime));

  if (isPending) return <p>Loading for the first time...</p>;
  if (isError) return <p role="alert">This product could not be loaded.</p>;
  return (
    <p>
      {data.name}: €{data.price} {isFetching && "(checking...)"}
    </p>
  );
}

function FreshDemo() {
  const [id, setId] = useState(1);
  const [staleTime, setStaleTime] = useState(0);

  return (
    <QueryClientProvider client={queryClient}>
      <label>
        Fresh for{" "}
        <select value={staleTime} onChange={(event) => setStaleTime(Number(event.target.value))}>
          <option value={0}>0 seconds (default)</option>
          <option value={20_000}>20 seconds</option>
        </select>
      </label>
      <div>
        {[1, 2, 3].map((item) => (
          <button key={item} aria-pressed={item === id} onClick={() => setId(item)}>
            Product {item}
          </button>
        ))}
      </div>
      <ProductDetails id={id} staleTime={staleTime} />
      <NetworkLog />
    </QueryClientProvider>
  );
}

export default FreshDemo;
