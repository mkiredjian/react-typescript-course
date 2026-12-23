import { QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router";
import App from "./app/App";
import { createQueryClient } from "./app/queryClient";
import { startDemoApi } from "./mocks/demo";
import "./index.css";

startDemoApi();
const queryClient = createQueryClient();

function BoardsDemo() {
  return (
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <App />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

export default BoardsDemo;
