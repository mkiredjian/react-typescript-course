import WishButton from "./WishButton";
import { useWishlist } from "./wishlistStore";

function WishlistPage() {
  const wishes = useWishlist((state) => state.wishes);

  return (
    <>
      <h1>Wish list</h1>
      {wishes.length === 0 ? (
        <p>Click on a star to remember a book.</p>
      ) : (
        <ul className="list">
          {wishes.map((wish) => (
            <li key={wish.bookId}>
              {wish.title} <WishButton {...wish} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default WishlistPage;
