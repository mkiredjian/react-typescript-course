import { Suspense, use, useState, useTransition } from "react";
import { fetchReviews } from "./reviews";

function ReviewCount({ productId }: { productId: number }) {
  const reviews = use(fetchReviews(productId));
  return (
    <p>
      Product {productId} has {reviews.length} review(s).
    </p>
  );
}

function TransitionDemo() {
  const [productId, setProductId] = useState(1);
  const [isPending, startTransition] = useTransition();

  function handleChange(id: number) {
    startTransition(() => {
      setProductId(id);
    });
  }

  return (
    <div>
      <button onClick={() => handleChange(1)}>Product 1</button>
      <button onClick={() => handleChange(2)}>Product 2</button>
      <div style={{ opacity: isPending ? 0.5 : 1 }}>
        <Suspense fallback={<p>First loading...</p>}>
          <ReviewCount productId={productId} />
        </Suspense>
      </div>
      {isPending && <p>Updating...</p>}
    </div>
  );
}

export default TransitionDemo;
