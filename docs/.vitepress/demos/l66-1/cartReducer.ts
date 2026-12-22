export type Product = { id: number; name: string; price: number };
export type CartItem = Product & { quantity: number };

export type CartAction =
  | { type: "added"; product: Product }
  | { type: "removed"; id: number }
  | { type: "cleared" };

export function cartReducer(items: CartItem[], action: CartAction): CartItem[] {
  switch (action.type) {
    case "added": {
      const exists = items.some((item) => item.id === action.product.id);
      return exists
        ? items.map((item) =>
            item.id === action.product.id
              ? { ...item, quantity: item.quantity + 1 }
              : item,
          )
        : [...items, { ...action.product, quantity: 1 }];
    }
    case "removed":
      return items.filter((item) => item.id !== action.id);
    case "cleared":
      return [];
  }
}
