import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, useLocation } from "react-router";
import App from "./app/App";
import "./index.css";

const queryClient = new QueryClient();

function AddressLine() {
  const { pathname, search } = useLocation();
  return (
    <p className="mt-6 rounded bg-stone-200 p-2 font-mono text-sm break-all">
      {pathname + search}
    </p>
  );
}

function ShopDemo() {
  return (
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <App />
        <AddressLine />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

export default ShopDemo;
