import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import type { FieldErrors } from "react-hook-form";
import { z } from "zod";
import StarRating from "./StarRating";
import TextField from "./TextField";

const topics = ["Quality", "Price", "Delivery"] as const;

const reviewSchema = z.object({
  title: z.string().trim().min(3, "Please write a short title"),
  stars: z.number().min(1, "Please choose 1 to 5 stars"),
  topics: z.array(z.enum(topics)).min(1, "Please choose at least one topic"),
  wouldBuyAgain: z.enum(["yes", "no"], "Please choose an answer"),
  usedFor: z.string().min(1, "Please choose"),
});

const fieldNames = reviewSchema.keyof().options; // ["title", "stars", ...]

function ReviewForm() {
  const [result, setResult] = useState("");
  const {
    register,
    control,
    handleSubmit,
    setFocus,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(reviewSchema),
    shouldFocusError: false,
    defaultValues: { title: "", stars: 0, topics: [], usedFor: "" },
  });

  function focusFirstError(found: FieldErrors) {
    const first = fieldNames.find((name) => found[name]);
    if (first) setFocus(first);
  }

  return (
    <form
      onSubmit={handleSubmit((values) => setResult(JSON.stringify(values)), focusFirstError)}
      noValidate
    >
      <TextField label="Title" error={errors.title?.message} {...register("title")} />

      <Controller
        name="stars"
        control={control}
        render={({ field, fieldState }) => (
          <StarRating
            label="Rating"
            value={field.value}
            onChange={field.onChange}
            ref={field.ref}
            error={fieldState.error?.message}
          />
        )}
      />

      <fieldset>
        <legend>What is your review about?</legend>
        {topics.map((topic) => (
          <label key={topic}>
            <input type="checkbox" value={topic} {...register("topics")} /> {topic}{" "}
          </label>
        ))}
        <p className="error">{errors.topics?.message}</p>
      </fieldset>

      <fieldset>
        <legend>Would you buy it again?</legend>
        <label>
          <input type="radio" value="yes" {...register("wouldBuyAgain")} /> Yes
        </label>{" "}
        <label>
          <input type="radio" value="no" {...register("wouldBuyAgain")} /> No
        </label>
        <p className="error">{errors.wouldBuyAgain?.message}</p>
      </fieldset>

      <label>
        Used for{" "}
        <select {...register("usedFor")}>
          <option value="">Please choose</option>
          <option>Home</option>
          <option>Office</option>
        </select>
      </label>
      <p className="error">{errors.usedFor?.message}</p>

      <button>Send the review</button>
      {result && (
        <p role="status">
          <code>{result}</code>
        </p>
      )}
    </form>
  );
}

export default ReviewForm;
