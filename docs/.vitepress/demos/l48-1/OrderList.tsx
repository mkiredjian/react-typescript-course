type OrderState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "success"; orders: string[] };

type OrderListProps = {
  state: OrderState;
};

function OrderList({ state }: OrderListProps) {
  if (state.status === "loading") {
    return <p>Loading your orders...</p>;
  }

  if (state.status === "error") {
    return <p role="alert">Something went wrong: {state.message}</p>;
  }

  if (state.orders.length === 0) {
    return <p>You have no orders yet.</p>;
  }

  return <p>Your orders: {state.orders.join(", ")}</p>;
}

export default OrderList;
