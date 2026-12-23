type Props = {
  label: string;
  value: number;
  onChange: (value: number) => void;
  error?: string;
  ref?: React.Ref<HTMLButtonElement>;
};

function StarRating({ label, value, onChange, error, ref }: Props) {
  return (
    <div role="group" aria-label={label}>
      {label}{" "}
      {[1, 2, 3, 4, 5].map((stars) => (
        <button
          key={stars}
          ref={stars === 1 ? ref : undefined}
          type="button"
          aria-label={`${stars} ${stars === 1 ? "star" : "stars"}`}
          aria-pressed={stars === value}
          onClick={() => onChange(stars)}
        >
          {stars <= value ? "★" : "☆"}
        </button>
      ))}
      <p className="error">{error}</p>
    </div>
  );
}

export default StarRating;
