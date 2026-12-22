import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { MIN_LETTERS, placesQuery } from "./places";
import type { Place } from "./places";
import { useDebouncedValue } from "./useDebouncedValue";

function PlaceSearch({ onSelect }: { onSelect: (place: Place) => void }) {
  const [text, setText] = useState("");
  const [locationError, setLocationError] = useState("");
  const query = useDebouncedValue(text.trim());
  const { data: places, isError, isFetching } = useQuery(placesQuery(query));
  const isOpen = text.trim().length >= MIN_LETTERS;

  function select(place: Place) {
    onSelect(place);
    setText("");
  }

  function selectMyLocation() {
    setLocationError("");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) =>
        select({
          name: "My location",
          latitude: coords.latitude,
          longitude: coords.longitude,
        }),
      () => setLocationError("Your position is not available. Please search for a city."),
      { timeout: 10_000 },
    );
  }

  return (
    <search>
      <label>
        Place{" "}
        <input
          type="search"
          placeholder="Yerevan, Beirut, ..."
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
      </label>
      <button onClick={selectMyLocation}>📍 My location</button>
      {locationError && <p role="alert">{locationError}</p>}
      {isOpen && (
        <div className="card">
          {isFetching && <p>Searching...</p>}
          {isError && <p role="alert">The search doesn't work at the moment.</p>}
          {places?.length === 0 && <p>No place with the name "{query}" was found.</p>}
          <ul className="plain-list">
            {places?.map((place) => (
              <li key={place.id}>
                <button onClick={() => select(place)}>
                  {place.name} <span className="hint">{place.region}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </search>
  );
}

export default PlaceSearch;
