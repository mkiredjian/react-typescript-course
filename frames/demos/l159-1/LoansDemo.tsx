import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import LoansPage from "./features/loans/LoansPage";
import { startDemoServer } from "./demoServer";
import "./app.css";

startDemoServer();
const queryClient = new QueryClient();

function LoansDemo() {
  return (
    <QueryClientProvider client={queryClient}>
      <main>
        <LoansPage />
      </main>
    </QueryClientProvider>
  );
}

export default LoansDemo;
