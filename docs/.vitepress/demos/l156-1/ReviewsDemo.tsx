import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import Reviews from "./Reviews";
import { reviewSchema } from "./review";
import type { Review, ReviewsApi } from "./review";

const wait = () => new Promise((resolve) => setTimeout(resolve, 400));

const saved: Review[] = [
  { id: "1", author: "Ben", text: "Very bright.\nI like it!", website: "", stars: 5 },
  // An attack that is already in the database
  reviewSchema.parse({
    id: "2",
    author: "Mallory",
    text: `<img src="x" onerror="alert('attack')"> Great lamp!`,
    website: "javascript:alert('attack')",
    stars: 1,
  }),
];

const demoApi: ReviewsApi = {
  load: async () => {
    await wait();
    return [...saved];
  },
  add: async (_productId, review) => {
    await wait();
    const added = { ...review, id: crypto.randomUUID(), author: "You" };
    saved.push(added);
    return added;
  },
};

function ReviewsDemo() {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      <Reviews productId="lamp" api={demoApi} />
    </QueryClientProvider>
  );
}

export default ReviewsDemo;
