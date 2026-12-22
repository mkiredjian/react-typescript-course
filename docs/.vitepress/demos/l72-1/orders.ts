export type Order = { id: number; customer: string; total: number; isOpen: boolean };

const orders: Order[] = [
  { id: 101, customer: "Anna", total: 920, isOpen: true },
  { id: 102, customer: "Ben", total: 40, isOpen: false },
  { id: 103, customer: "Carla", total: 300, isOpen: true },
];

export async function fetchOrders(): Promise<Order[]> {
  await new Promise((resolve) => setTimeout(resolve, 600));
  return orders;
}
