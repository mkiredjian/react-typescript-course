import { useState } from "react";
import OrderTable from "./OrderTable";
import { useOrders } from "./useOrders";

function OrdersPage() {
  const { orders, isLoading } = useOrders();
  const [onlyOpen, setOnlyOpen] = useState(false);

  if (isLoading) return <p>Loading orders...</p>;

  const visibleOrders = onlyOpen ? orders.filter((order) => order.isOpen) : orders;

  return (
    <section>
      <label>
        <input
          type="checkbox"
          checked={onlyOpen}
          onChange={(event) => setOnlyOpen(event.target.checked)}
        />{" "}
        Only open orders
      </label>
      <OrderTable orders={visibleOrders} />
    </section>
  );
}

export default OrdersPage;
