import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Wish = { bookId: number; title: string };

type WishlistState = {
  wishes: Wish[];
  toggle: (wish: Wish) => void;
};

export function toggleWish(wishes: Wish[], wish: Wish): Wish[] {
  return wishes.some(({ bookId }) => bookId === wish.bookId)
    ? wishes.filter(({ bookId }) => bookId !== wish.bookId)
    : [...wishes, wish];
}

export const useWishlist = create<WishlistState>()(
  persist(
    (set) => ({
      wishes: [],
      toggle: (wish) => set((state) => ({ wishes: toggleWish(state.wishes, wish) })),
    }),
    { name: "library-wishlist", version: 1 },
  ),
);
