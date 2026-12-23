import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import ReviewForm from "./ReviewForm";
import ReviewList from "./ReviewList";
import { getAverage } from "./review";
import type { NewReview, ReviewsApi } from "./review";

function Reviews({ productId, api }: { productId: string; api: ReviewsApi }) {
  const queryClient = useQueryClient();
  const queryKey = ["reviews", productId];
  const { data: reviews, isError } = useQuery({ queryKey, queryFn: () => api.load(productId) });
  const { mutateAsync: addReview } = useMutation({
    mutationFn: (review: NewReview) => api.add(productId, review),
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
  });

  return (
    <section aria-label="Reviews">
      {isError && <p role="alert">The reviews could not be loaded.</p>}
      {!reviews && !isError && <p>Loading...</p>}
      {reviews && (
        <>
          <p>Average: {getAverage(reviews) ?? "–"}</p>
          <ReviewList reviews={reviews} />
        </>
      )}
      <ReviewForm
        onSubmit={async (review) => {
          await addReview(review);
        }}
      />
    </section>
  );
}

export default Reviews;
