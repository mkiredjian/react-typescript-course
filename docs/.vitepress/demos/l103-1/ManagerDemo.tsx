import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import App from "./App";
import DemoBrowser from "./DemoBrowser";
import NetworkLog from "./NetworkLog";

const queryClient = new QueryClient();

function ManagerDemo() {
  return (
    <QueryClientProvider client={queryClient}>
      <DemoBrowser>
        <App />
      </DemoBrowser>
      <NetworkLog />
    </QueryClientProvider>
  );
}

export default ManagerDemo;
