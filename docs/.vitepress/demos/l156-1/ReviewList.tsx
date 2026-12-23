import type { Review } from "./review";

function ReviewList({ reviews }: { reviews: Review[] }) {
  if (reviews.length === 0) return <p>There are no reviews yet. Be the first!</p>;

  return (
    <ul style={{ listStyle: "none", padding: 0 }}>
      {reviews.map(({ id, author, stars, text, website }) => (
        <li key={id} className="card">
          <strong>{author}</strong>{" "}
          <span role="img" aria-label={`${stars} of 5 stars`}>
            {"★".repeat(stars)}
            {"☆".repeat(5 - stars)}
          </span>
          <p style={{ whiteSpace: "pre-line", overflowWrap: "anywhere" }}>{text}</p>
          {website && (
            <a href={website} target="_blank" rel="noopener noreferrer nofollow">
              {new URL(website).hostname}
            </a>
          )}
        </li>
      ))}
    </ul>
  );
}

export default ReviewList;
