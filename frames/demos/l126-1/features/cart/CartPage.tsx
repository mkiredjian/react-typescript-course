import { Link } from "react-router";
import { formatPrice } from "../../lib/money";
import Button from "../../ui/Button";
import { buttonStyles } from "../../ui/buttonStyles";
import ProductPicture from "../products/ProductPicture";
import { MAX_QUANTITY, useCartStore } from "./cartStore";
import { useCart } from "./useCart";

function CartPage() {
  const { lines, total, isEmpty, isPending, hasError, canOrder, refetch } = useCart();
  const setQuantity = useCartStore((state) => state.setQuantity);
  const remove = useCartStore((state) => state.remove);

  return (
    <>
      <title>Cart | Home &amp; Desk</title>
      <h1 className="mb-4 text-2xl font-bold md:text-4xl">Your cart</h1>

      {isEmpty && (
        <p>
          Your cart is empty.{" "}
          <Link to="/products" className="text-brand underline">
            Find something nice
          </Link>
        </p>
      )}
      {!isEmpty && isPending && <p>Loading your cart...</p>}
      {hasError && (
        <div role="alert">
          <p className="mb-2">Your cart could not be loaded. Nothing is lost.</p>
          <Button onClick={() => refetch()}>Try again</Button>
        </div>
      )}

      {lines.length > 0 && (
        <>
          <ul className="divide-y divide-line border-y border-line">
            {lines.map(({ product, quantity, sum, isAvailable }) => (
              <li key={product.id} className="flex flex-wrap items-center gap-4 py-4">
                <ProductPicture product={product} className="size-16 rounded-lg text-3xl" />
                <div className="min-w-0 flex-1 basis-40">
                  <Link to={`/products/${product.slug}`} className="font-semibold underline">
                    {product.name}
                  </Link>
                  <p className="text-sm text-ink-soft">
                    {formatPrice(product.priceInCents)} each
                  </p>
                  {!isAvailable && (
                    <p className="text-sm text-red-700">Only {product.stock} left</p>
                  )}
                </div>
                <select
                  aria-label={`Quantity of ${product.name}`}
                  value={quantity}
                  onChange={(event) => setQuantity(product.id, Number(event.target.value))}
                  className="h-11 rounded-lg border border-stone-500 bg-white px-2"
                >
                  {Array.from({ length: MAX_QUANTITY }, (_, index) => (
                    <option key={index}>{index + 1}</option>
                  ))}
                </select>
                <strong className="ml-auto w-24 text-right">{formatPrice(sum)}</strong>
                <Button
                  variant="secondary"
                  aria-label={`Remove ${product.name}`}
                  onClick={() => remove(product.id)}
                >
                  ✕
                </Button>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap items-center justify-end gap-4">
            <p className="text-lg">
              Total: <strong>{formatPrice(total)}</strong>
            </p>
            {canOrder ? (
              <Link to="/checkout" className={buttonStyles()}>
                Go to checkout
              </Link>
            ) : (
              <p className="text-red-700">Please change the quantity first.</p>
            )}
          </div>
        </>
      )}
    </>
  );
}

export default CartPage;
