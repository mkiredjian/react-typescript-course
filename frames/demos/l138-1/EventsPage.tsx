import { useState } from "react";
import { Link } from "react-router";
import FavoriteButton from "./FavoriteButton";
import { useFavorites } from "./FavoritesProvider";
import { formatMoney } from "./money";
import { getStatus } from "./status";
import { useEvents } from "./useEvents";

function EventsPage() {
  const { data: events, isError, refetch } = useEvents();
  const { ids } = useFavorites();
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  if (isError) {
    return (
      <div role="alert">
        <p>The concerts could not be loaded.</p>
        <button type="button" onClick={() => refetch()}>
          Try again
        </button>
      </div>
    );
  }
  if (!events) return <p>Loading...</p>;

  const visible = onlyFavorites ? events.filter((event) => ids.has(event.id)) : events;

  return (
    <>
      <h1>Concerts</h1>
      <label>
        <input
          type="checkbox"
          checked={onlyFavorites}
          onChange={(event) => setOnlyFavorites(event.target.checked)}
        />{" "}
        Only my favorites
      </label>
      {visible.length === 0 ? (
        <p>No concerts here yet.</p>
      ) : (
        <ul className="events">
          {visible.map((event) => (
            <li key={event.id}>
              <span>
                <Link to={`/events/${event.id}`}>{event.title}</Link>
                <br />
                {formatMoney(event.ticketPrice)}, {getStatus(event.available)}
              </span>
              <FavoriteButton id={event.id} title={event.title} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default EventsPage;
