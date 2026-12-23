import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import ProductsPage from "./features/products/ProductsPage";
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

function CatalogDemo() {
  return (
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={["/products"]}>
        <Routes>
          <Route path="/products" element={<ProductsPage />} />
          <Route path="/products/:slug" element={<p>This page comes in Lesson 125.</p>} />
        </Routes>
        <AddressLine />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

export default CatalogDemo;
