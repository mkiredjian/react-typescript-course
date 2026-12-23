import { Link, Navigate, useLocation } from "react-router";
import { formatPrice } from "../../lib/money";
import { buttonStyles } from "../../ui/buttonStyles";
import type { Order } from "./order";

function isOrder(value: unknown): value is Order {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "string" &&
    "total" in value &&
    typeof value.total === "number"
  );
}

function OrderDonePage() {
  const order: unknown = useLocation().state?.order;
  if (!isOrder(order)) return <Navigate to="/products" replace />;

  return (
    <div className="py-8 text-center">
      <title>Thank you! | Home &amp; Desk</title>
      <p aria-hidden="true" className="text-6xl">
        🎉
      </p>
      <h1 className="my-4 text-2xl font-bold md:text-4xl">Thank you for your order!</h1>
      <p>
        Your order number is <strong>{order.id}</strong>.
      </p>
      <p className="mb-6">Total: {formatPrice(order.total)}</p>
      <Link to="/products" className={buttonStyles("secondary")}>
        Continue shopping
      </Link>
    </div>
  );
}

export default OrderDonePage;
