import { useBorrowBook } from "./useLoans";

type Props = { bookId: number; title: string; onBorrowed?: () => void };

function BorrowButton({ bookId, title, onBorrowed }: Props) {
  const borrow = useBorrowBook();

  return (
    <span>
      <button
        type="button"
        aria-label={`Borrow ${title}`}
        disabled={borrow.isPending || borrow.isSuccess}
        onClick={() => borrow.mutate(bookId, { onSettled: onBorrowed })}
      >
        Borrow
      </button>
      {borrow.isError && <span role="alert"> Somebody was faster.</span>}
    </span>
  );
}

export default BorrowButton;
