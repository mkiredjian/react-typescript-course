import type { Order } from "./orders";

function OrderTable({ orders }: { orders: Order[] }) {
  if (orders.length === 0) return <p>No orders.</p>;

  return (
    <table>
      <thead>
        <tr>
          <th>Number</th>
          <th>Customer</th>
          <th>Total</th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>
        {orders.map((order) => (
          <tr key={order.id}>
            <td>{order.id}</td>
            <td>{order.customer}</td>
            <td>${order.total}</td>
            <td>{order.isOpen ? "Open" : "Closed"}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default OrderTable;
