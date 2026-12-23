import { cn } from "../../lib/cn";
import type { Category, Product } from "./types";

const colors: Record<Category, string> = {
  lamps: "bg-amber-100",
  desks: "bg-stone-200",
  chairs: "bg-teal-100",
  storage: "bg-sky-100",
};

type Props = { product: Product; className?: string };

function ProductPicture({ product, className }: Props) {
  return (
    <div
      aria-hidden="true"
      className={cn("grid place-items-center text-6xl", colors[product.category], className)}
    >
      {product.icon}
    </div>
  );
}

export default ProductPicture;
