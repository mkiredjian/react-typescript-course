import { createContext, useContext, useReducer } from "react";
import type { Dispatch, ReactNode } from "react";
import { cartReducer } from "./cartReducer";
import type { CartAction, CartItem } from "./cartReducer";

const CartContext = createContext<CartItem[] | null>(null);
const CartDispatchContext = createContext<Dispatch<CartAction> | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, dispatch] = useReducer(cartReducer, []);

  return (
    <CartContext value={items}>
      <CartDispatchContext value={dispatch}>{children}</CartDispatchContext>
    </CartContext>
  );
}

export function useCart() {
  const items = useContext(CartContext);
  if (items === null) throw new Error("useCart must be used inside CartProvider");

  return {
    items,
    count: items.reduce((sum, item) => sum + item.quantity, 0),
    total: items.reduce((sum, item) => sum + item.price * item.quantity, 0),
  };
}

export function useCartDispatch() {
  const dispatch = useContext(CartDispatchContext);
  if (dispatch === null) {
    throw new Error("useCartDispatch must be used inside CartProvider");
  }
  return dispatch;
}
