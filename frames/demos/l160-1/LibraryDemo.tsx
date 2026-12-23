import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router";
import App from "./app/App";
import { startDemoServer } from "./demoServer";
import "./app.css";

startDemoServer();
const queryClient = new QueryClient();

function LibraryDemo() {
  return (
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <App />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

export default LibraryDemo;
