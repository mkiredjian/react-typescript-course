export type OrderRequest = { productId: number; quantity: number; price: number };
type Answer = { status: number; message: string };

const prices: Record<number, number> = { 1: 900, 2: 20 };

/** ❌ Believes everything that the browser sends. */
export function naiveServer(order: OrderRequest): Answer {
  return { status: 201, message: `Sold for €${order.price * order.quantity}` };
}

/** ✅ Uses only what the customer may decide: product and quantity. */
export function carefulServer(order: OrderRequest): Answer {
  const price = prices[order.productId];
  if (price === undefined) return { status: 404, message: "This product doesn't exist" };
  if (!Number.isInteger(order.quantity) || order.quantity < 1 || order.quantity > 10) {
    return { status: 400, message: "The quantity must be from 1 to 10" };
  }
  return { status: 201, message: `Sold for €${price * order.quantity}` };
}
