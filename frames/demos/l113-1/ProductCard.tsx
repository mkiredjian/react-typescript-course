import type { CSSProperties } from "react";
import { clsx } from "clsx";

type Props = { title: string; price: number; isOnSale?: boolean; stockPercent: number };

function ProductCard({ title, price, isOnSale = false, stockPercent }: Props) {
  const stockStyle = { "--percent": stockPercent } as CSSProperties;

  return (
    <article className={clsx("product-card", isOnSale && "product-card--sale")}>
      <h3 className="product-card__title">{title}</h3>
      <p className="product-card__price">€{price}</p>
      <div className="stock">
        <div className="stock__bar" style={stockStyle} />
      </div>
    </article>
  );
}

export default ProductCard;
