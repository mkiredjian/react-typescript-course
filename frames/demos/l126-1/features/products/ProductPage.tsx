import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router";
import { ApiError } from "../../lib/http";
import { formatPrice } from "../../lib/money";
import Button from "../../ui/Button";
import { MAX_QUANTITY, useCartStore } from "../cart/cartStore";
import ProductPicture from "./ProductPicture";
import { productQuery } from "./queries";
import type { Product } from "./types";

function AddToCart({ product }: { product: Product }) {
  const [quantity, setQuantity] = useState(1);
  const inCart = useCartStore((state) => state.quantities[product.id] ?? 0);
  const add = useCartStore((state) => state.add);
  const free = Math.min(product.stock, MAX_QUANTITY) - inCart;

  if (product.stock === 0) return <p className="font-semibold text-red-700">Sold out</p>;

  return (
    <>
      {free > 0 ? (
        <div className="flex items-end gap-3">
          <label className="font-medium">
            Quantity
            <select
              value={Math.min(quantity, free)}
              onChange={(event) => setQuantity(Number(event.target.value))}
              className="mt-1 block h-11 rounded-lg border border-stone-500 bg-white px-3"
            >
              {Array.from({ length: free }, (_, index) => (
                <option key={index}>{index + 1}</option>
              ))}
            </select>
          </label>
          <Button
            onClick={() => {
              add(product.id, Math.min(quantity, free));
              setQuantity(1);
            }}
          >
            Add to cart
          </Button>
        </div>
      ) : (
        <p>You already have the maximum in your cart.</p>
      )}
      <p role="status" className="mt-3">
        {inCart > 0 && (
          <>
            ✓ {inCart} in your cart.{" "}
            <Link to="/cart" className="text-brand underline">
              Go to the cart
            </Link>
          </>
        )}
      </p>
    </>
  );
}

function ProductPage() {
  const { slug = "" } = useParams();
  const { data: product, isPending, error, refetch } = useQuery(productQuery(slug));

  if (isPending) return <p>Loading the product...</p>;

  if (!product) {
    const isMissing = error instanceof ApiError && error.status === 404;
    return (
      <div role="alert">
        <p className="mb-2">
          {isMissing ? "This product doesn't exist." : "The product could not be loaded."}
        </p>
        {isMissing ? (
          <Link to="/products" className="text-brand underline">
            See all products
          </Link>
        ) : (
          <Button onClick={() => refetch()}>Try again</Button>
        )}
      </div>
    );
  }

  return (
    <article className="grid gap-6 md:grid-cols-2">
      <title>{`${product.name} | Home & Desk`}</title>
      <ProductPicture product={product} className="min-h-56 rounded-2xl text-9xl" />
      <div>
        <h1 className="text-2xl font-bold md:text-4xl">{product.name}</h1>
        <p className="mt-1 text-ink-soft">Rating: {product.rating} of 5</p>
        <p className="my-4 text-2xl font-semibold">{formatPrice(product.priceInCents)}</p>
        <p className="mb-6">{product.description}</p>
        <AddToCart key={product.id} product={product} />
      </div>
    </article>
  );
}

export default ProductPage;
