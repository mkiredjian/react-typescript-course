import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import App from "./App";
import DemoBrowser from "./DemoBrowser";

const queryClient = new QueryClient();

function WeatherDemo() {
  return (
    <QueryClientProvider client={queryClient}>
      <DemoBrowser start="/?name=Yerevan&lat=40.18&lon=44.51">
        <App />
      </DemoBrowser>
    </QueryClientProvider>
  );
}

export default WeatherDemo;
