import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { productsByIdsQuery } from "../products/queries";
import { useCartStore } from "./cartStore";

export function useCart() {
  const quantities = useCartStore((state) => state.quantities);
  const ids = Object.keys(quantities).map(Number);
  const { data: products, isPending, refetch } = useQuery({
    ...productsByIdsQuery(ids),
    placeholderData: keepPreviousData,
  });

  const lines = (products ?? [])
    .filter((product) => quantities[product.id] !== undefined)
    .map((product) => {
      const quantity = quantities[product.id];
      return {
        product,
        quantity,
        sum: product.priceInCents * quantity,
        isAvailable: product.stock >= quantity,
      };
    });

  return {
    lines,
    total: lines.reduce((sum, line) => sum + line.sum, 0),
    isEmpty: ids.length === 0,
    isPending,
    hasError: !isPending && !products,
    canOrder: lines.length > 0 && lines.every((line) => line.isAvailable),
    refetch,
  };
}
