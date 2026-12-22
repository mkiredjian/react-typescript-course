import { Link } from "react-router";
import { placeToParams } from "./places";
import type { Place } from "./places";

type Props = { places: Place[]; onRemove: (place: Place) => void };

function SavedPlaces({ places, onRemove }: Props) {
  if (places.length === 0) return null;

  return (
    <nav aria-label="Saved places">
      {places.map((place) => {
        const params = placeToParams(place).toString();
        return (
          <span key={params} className="chip">
            <Link to={{ search: params }}>{place.name}</Link>
            <button aria-label={`Remove ${place.name}`} onClick={() => onRemove(place)}>
              ✕
            </button>
          </span>
        );
      })}
    </nav>
  );
}

export default SavedPlaces;
