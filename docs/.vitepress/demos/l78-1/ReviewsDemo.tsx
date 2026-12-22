import { Suspense, use, useState } from "react";
import { ErrorBoundary } from "react-error-boundary";
import { fetchReviews } from "./reviews";

function Reviews({ productId }: { productId: number }) {
  const reviews = use(fetchReviews(productId));

  return (
    <ul>
      {reviews.map((review) => (
        <li key={review.id}>
          {"★".repeat(review.stars)} {review.text}
        </li>
      ))}
    </ul>
  );
}

function ReviewsDemo() {
  const [productId, setProductId] = useState(1);

  return (
    <div>
      <button onClick={() => setProductId(1)}>Laptop</button>
      <button onClick={() => setProductId(2)}>Mouse</button>
      <button onClick={() => setProductId(3)}>Unknown</button>

      <ErrorBoundary
        fallbackRender={({ error }) => (
          <p role="alert">{error instanceof Error ? error.message : "Error"}</p>
        )}
        resetKeys={[productId]}
      >
        <Suspense fallback={<p>Loading reviews...</p>}>
          <Reviews productId={productId} />
        </Suspense>
      </ErrorBoundary>
    </div>
  );
}

export default ReviewsDemo;
