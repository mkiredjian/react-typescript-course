import { create } from "zustand";

export type Product = { id: number; name: string; price: number };
export type CartItem = Product & { quantity: number };

type CartStore = {
  items: CartItem[];
  addProduct: (product: Product) => void;
  removeItem: (id: number) => void;
  clear: () => void;
};

export const useCartStore = create<CartStore>()((set) => ({
  items: [],

  addProduct: (product) =>
    set((state) => {
      const exists = state.items.some((item) => item.id === product.id);
      return {
        items: exists
          ? state.items.map((item) =>
              item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item,
            )
          : [...state.items, { ...product, quantity: 1 }],
      };
    }),

  removeItem: (id) =>
    set((state) => ({ items: state.items.filter((item) => item.id !== id) })),

  clear: () => set({ items: [] }),
}));

export const selectCount = (state: CartStore) =>
  state.items.reduce((sum, item) => sum + item.quantity, 0);
