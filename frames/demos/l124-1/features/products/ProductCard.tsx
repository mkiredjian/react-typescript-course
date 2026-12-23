import { Link } from "react-router";
import { formatPrice } from "../../lib/money";
import ProductPicture from "./ProductPicture";
import type { Product } from "./types";

function ProductCard({ product }: { product: Product }) {
  return (
    <article className="group relative h-full overflow-hidden rounded-2xl border border-line bg-white transition hover:shadow-lg">
      <ProductPicture product={product} className="h-36" />
      <div className="p-4">
        <h2 className="font-semibold group-hover:underline">
          <Link to={`/products/${product.slug}`} className="after:absolute after:inset-0">
            {product.name}
          </Link>
        </h2>
        <p className="text-sm text-ink-soft">
          <span aria-hidden="true">★ </span>
          <span className="sr-only">Rating: </span>
          {product.rating} of 5
        </p>
        <p className="mt-2 flex items-baseline justify-between">
          <strong>{formatPrice(product.priceInCents)}</strong>
          {product.stock === 0 && <span className="text-sm text-red-700">Sold out</span>}
        </p>
      </div>
    </article>
  );
}

export default ProductCard;
