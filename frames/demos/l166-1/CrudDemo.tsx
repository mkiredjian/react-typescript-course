import { QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router";
import App from "./app/App";
import { createQueryClient } from "./app/queryClient";
import { startDemoApi } from "./mocks/demo";
import { showToast } from "./ui/toasts";
import "./index.css";

startDemoApi("u1"); // Anna is logged in
const queryClient = createQueryClient();

async function changeAsColleague() {
  const list = await (await fetch("/api/customers")).json();
  const [first] = list.items;
  await fetch(`/api/customers/${first.id}`, {
    method: "PUT",
    body: JSON.stringify({ ...first, plan: "business" }),
  });
  showToast(`Ben has changed ${first.name} to business`);
}

function CrudDemo() {
  return (
    <QueryClientProvider client={queryClient}>
      <p className="bg-slate-200 p-2 text-sm">
        <button
          className="cursor-pointer underline"
          onClick={() => setTimeout(changeAsColleague, 6000)}
        >
          In 6 seconds, a colleague changes the first customer
        </button>
      </p>
      <MemoryRouter initialEntries={["/customers"]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

export default CrudDemo;
