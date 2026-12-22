import { useState } from "react";

function StarRating() {
  const [rating, setRating] = useState(0);

  return (
    <div>
      {[1, 2, 3, 4, 5].map((star) => (
        <button key={star} onClick={() => setRating(star)} aria-label={`${star} stars`}>
          {star <= rating ? "★" : "☆"}
        </button>
      ))}
      <p>{rating === 0 ? "Not rated yet" : `You gave ${rating} of 5`}</p>
    </div>
  );
}

export default StarRating;
