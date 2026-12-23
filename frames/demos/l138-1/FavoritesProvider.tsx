import { createContext, use, useState } from "react";
import type { ReactNode } from "react";

type Favorites = {
  ids: ReadonlySet<string>;
  toggle: (id: string) => void;
};

const FavoritesContext = createContext<Favorites | null>(null);

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const [ids, setIds] = useState<ReadonlySet<string>>(new Set());

  function toggle(id: string) {
    setIds((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  return <FavoritesContext value={{ ids, toggle }}>{children}</FavoritesContext>;
}

// oxlint-disable-next-line react/only-export-components
export function useFavorites(): Favorites {
  const favorites = use(FavoritesContext);
  if (!favorites) throw new Error("useFavorites needs a <FavoritesProvider>");
  return favorites;
}
