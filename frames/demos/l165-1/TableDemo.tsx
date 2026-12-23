import { QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, useLocation } from "react-router";
import App from "./app/App";
import { createQueryClient } from "./app/queryClient";
import { startDemoApi } from "./mocks/demo";
import "./index.css";

startDemoApi("u3"); // Carla is logged in
const queryClient = createQueryClient();

function AddressLine() {
  const { pathname, search } = useLocation();
  return <p className="bg-slate-200 p-2 font-mono text-sm break-all">{pathname + search}</p>;
}

function TableDemo() {
  return (
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={["/customers"]}>
        <App />
        <AddressLine />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

export default TableDemo;
