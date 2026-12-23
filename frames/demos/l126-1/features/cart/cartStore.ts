import { create } from "zustand";
import { persist } from "zustand/middleware";

export const MAX_QUANTITY = 10;

type Quantities = Record<number, number>;

type CartStore = {
  quantities: Quantities;
  add: (productId: number, quantity: number) => void;
  setQuantity: (productId: number, quantity: number) => void;
  remove: (productId: number) => void;
  clear: () => void;
};

const limit = (quantity: number) => Math.min(MAX_QUANTITY, Math.max(1, quantity));

function readQuantities(saved: unknown): Quantities {
  if (typeof saved !== "object" || saved === null || !("quantities" in saved)) return {};
  const entries = Object.entries(saved.quantities ?? {}).filter(
    (entry): entry is [string, number] =>
      Number.isInteger(Number(entry[0])) && Number.isInteger(entry[1]) && Number(entry[1]) > 0,
  );
  return Object.fromEntries(entries.map(([id, quantity]) => [id, limit(quantity)]));
}

export const useCartStore = create<CartStore>()(
  persist(
    (set) => ({
      quantities: {},

      add: (productId, quantity) =>
        set(({ quantities }) => ({
          quantities: {
            ...quantities,
            [productId]: limit((quantities[productId] ?? 0) + quantity),
          },
        })),

      setQuantity: (productId, quantity) =>
        set(({ quantities }) => ({
          quantities: { ...quantities, [productId]: limit(quantity) },
        })),

      remove: (productId) =>
        set(({ quantities }) => {
          const { [productId]: _removed, ...rest } = quantities;
          return { quantities: rest };
        }),

      clear: () => set({ quantities: {} }),
    }),
    {
      name: "shop:cart",
      partialize: ({ quantities }) => ({ quantities }),
      merge: (saved, current) => ({ ...current, quantities: readQuantities(saved) }),
    },
  ),
);

export const selectCount = ({ quantities }: CartStore) =>
  Object.values(quantities).reduce((sum, quantity) => sum + quantity, 0);
