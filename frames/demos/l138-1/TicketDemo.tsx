import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router";
import App from "./App";
import "./app.css";

const events = [
  { id: "1", title: "Night of Jazz", ticketPrice: 4500, available: 40 },
  { id: "2", title: "Rock at the Lake", ticketPrice: 6200, available: 3 },
  { id: "3", title: "Piano Evening", ticketPrice: 2800, available: 0 },
];
let nextOrder = 1001;

// This page has its own window, so nothing else is changed
window.fetch = async (input, init) => {
  await new Promise((resolve) => setTimeout(resolve, 500));
  if (String(input) !== "/api/orders") return Response.json(events);

  const order = JSON.parse(String(init?.body));
  const event = events.find((item) => item.id === order.eventId);
  if (!event || event.available < order.quantity) {
    return Response.json({ message: "There are not enough tickets left." }, { status: 409 });
  }
  event.available -= order.quantity;
  return Response.json({ orderNumber: String(nextOrder++) }, { status: 201 });
};

const queryClient = new QueryClient();

function TicketDemo() {
  return (
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <App />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

export default TicketDemo;
