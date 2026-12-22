export type CartItem = { id: number; name: string; price: number; quantity: number };

export type CartAction =
  | { type: "added"; product: Omit<CartItem, "quantity"> }
  | { type: "quantityChanged"; id: number; quantity: number }
  | { type: "removed"; id: number }
  | { type: "cleared" };

export function cartReducer(items: CartItem[], action: CartAction): CartItem[] {
  switch (action.type) {
    case "added": {
      const exists = items.some((item) => item.id === action.product.id);
      if (!exists) return [...items, { ...action.product, quantity: 1 }];

      return items.map((item) =>
        item.id === action.product.id ? { ...item, quantity: item.quantity + 1 } : item,
      );
    }
    case "quantityChanged":
      if (action.quantity <= 0) return items.filter((item) => item.id !== action.id);

      return items.map((item) =>
        item.id === action.id ? { ...item, quantity: action.quantity } : item,
      );
    case "removed":
      return items.filter((item) => item.id !== action.id);
    case "cleared":
      return [];
  }
}
