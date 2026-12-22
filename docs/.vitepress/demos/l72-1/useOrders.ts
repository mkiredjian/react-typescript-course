import { useEffect, useState } from "react";
import { fetchOrders } from "./orders";
import type { Order } from "./orders";

export function useOrders() {
  const [orders, setOrders] = useState<Order[] | null>(null);

  useEffect(() => {
    let isCurrent = true;
    fetchOrders().then((data) => {
      if (isCurrent) setOrders(data);
    });
    return () => {
      isCurrent = false;
    };
  }, []);

  return { orders: orders ?? [], isLoading: orders === null };
}
