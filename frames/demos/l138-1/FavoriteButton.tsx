import { useFavorites } from "./FavoritesProvider";

function FavoriteButton({ id, title }: { id: string; title: string }) {
  const { ids, toggle } = useFavorites();
  const isFavorite = ids.has(id);

  return (
    <button
      type="button"
      aria-pressed={isFavorite}
      aria-label={`Favorite: ${title}`}
      onClick={() => toggle(id)}
    >
      {isFavorite ? "★" : "☆"}
    </button>
  );
}

export default FavoriteButton;
