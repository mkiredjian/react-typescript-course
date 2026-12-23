import { z } from "zod";

/** Returns an https address or nothing. "example.com" becomes "https://example.com/". */
const websiteSchema = z
  .string()
  .trim()
  .transform((text) => (text === "" || /^[a-z][a-z\d+.-]*:/i.test(text) ? text : `https://${text}`))
  .refine(
    (text) => text === "" || (URL.canParse(text) && new URL(text).protocol === "https:"),
    "Please enter an address like https://example.com",
  );

/** What the customer may decide. Name, user and approval come from the server. */
export const newReviewSchema = z.object({
  text: z.string().trim().min(10, "Please write at least 10 characters").max(1000),
  website: websiteSchema,
  stars: z.coerce.number().int().min(1, "Please choose 1 to 5 stars").max(5),
});
export type NewReview = z.infer<typeof newReviewSchema>;

export const reviewSchema = z.object({
  id: z.string(),
  author: z.string(),
  text: z.string(),
  website: websiteSchema.catch(""),
  stars: z.number().min(1).max(5),
});
export type Review = z.infer<typeof reviewSchema>;

export type ReviewsApi = {
  load: (productId: string) => Promise<Review[]>;
  add: (productId: string, review: NewReview) => Promise<Review>;
};

export function getAverage(reviews: Review[]): string | null {
  if (reviews.length === 0) return null;
  const sum = reviews.reduce((total, { stars }) => total + stars, 0);
  return (sum / reviews.length).toFixed(1);
}
