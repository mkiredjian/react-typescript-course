import { useWishlist } from "./wishlistStore";
import type { Wish } from "./wishlistStore";

function WishButton({ bookId, title }: Wish) {
  const isWished = useWishlist(({ wishes }) => wishes.some((wish) => wish.bookId === bookId));
  const toggle = useWishlist((state) => state.toggle);

  return (
    <button
      type="button"
      aria-pressed={isWished}
      aria-label={`Wish list: ${title}`}
      onClick={() => toggle({ bookId, title })}
    >
      {isWished ? "★" : "☆"}
    </button>
  );
}

export default WishButton;
