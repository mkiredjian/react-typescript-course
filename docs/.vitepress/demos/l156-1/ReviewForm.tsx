import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { newReviewSchema } from "./review";
import type { NewReview } from "./review";

type Props = { onSubmit: (review: NewReview) => Promise<void> };

function ReviewForm({ onSubmit }: Props) {
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(newReviewSchema),
    defaultValues: { text: "", website: "", stars: "5" },
  });

  async function send(review: NewReview) {
    try {
      await onSubmit(review);
      reset();
    } catch {
      setError("root", { message: "Your review was not saved. Please try again." });
    }
  }

  return (
    <form onSubmit={(event) => handleSubmit(send)(event)} noValidate>
      <label>
        Stars{" "}
        <select {...register("stars")}>
          {[5, 4, 3, 2, 1].map((stars) => (
            <option key={stars}>{stars}</option>
          ))}
        </select>
      </label>
      <p>
        <label>
          Your review
          <br />
          <textarea rows={3} cols={34} aria-invalid={Boolean(errors.text)} {...register("text")} />
        </label>
      </p>
      <p className="error">{errors.text?.message}</p>
      <label>
        Your website (optional){" "}
        <input type="url" aria-invalid={Boolean(errors.website)} {...register("website")} />
      </label>
      <p className="error">{errors.website?.message}</p>
      <button disabled={isSubmitting}>{isSubmitting ? "Sending..." : "Send"}</button>
      {errors.root && <p role="alert">{errors.root.message}</p>}
    </form>
  );
}

export default ReviewForm;
