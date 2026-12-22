export type Review = { id: number; text: string; stars: number };

const reviews: Record<number, Review[]> = {
  1: [
    { id: 1, text: "Great laptop!", stars: 5 },
    { id: 2, text: "A bit loud", stars: 3 },
  ],
  2: [{ id: 3, text: "Small and good", stars: 4 }],
};

async function loadReviews(productId: number): Promise<Review[]> {
  await new Promise((resolve) => setTimeout(resolve, 1000));
  const result = reviews[productId];
  if (result === undefined) throw new Error("No reviews for this product");
  return result;
}

const cache = new Map<number, Promise<Review[]>>();

export function fetchReviews(productId: number): Promise<Review[]> {
  let promise = cache.get(productId);
  if (promise === undefined) {
    promise = loadReviews(productId);
    cache.set(productId, promise);
  }
  return promise;
}
