import OrderList from "./OrderList";

function App() {
  return (
    <main>
      <OrderList state={{ status: "loading" }} />
      <OrderList state={{ status: "error", message: "No connection" }} />
      <OrderList state={{ status: "success", orders: [] }} />
      <OrderList state={{ status: "success", orders: ["Laptop", "Mouse"] }} />
    </main>
  );
}

export default App;
