import { useSearchParams } from "react-router";
import PlaceSearch from "./PlaceSearch";
import SavedPlaces from "./SavedPlaces";
import WeatherPanel from "./WeatherPanel";
import { parsePlace, placeToParams } from "./places";
import type { Place } from "./places";
import type { Unit } from "./units";
import { useStoredState } from "./useStoredState";

const isUnit = (value: unknown): value is Unit => value === "C" || value === "F";

const isPlace = (value: unknown): value is Place =>
  typeof value === "object" &&
  value !== null &&
  "name" in value &&
  typeof value.name === "string" &&
  "latitude" in value &&
  typeof value.latitude === "number" &&
  "longitude" in value &&
  typeof value.longitude === "number";

const isPlaceList = (value: unknown): value is Place[] =>
  Array.isArray(value) && value.every(isPlace);

const isSamePlace = (a: Place, b: Place) =>
  placeToParams(a).toString() === placeToParams(b).toString();

function App() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [unit, setUnit] = useStoredState<Unit>("weather:unit", isUnit, "C");
  const [saved, setSaved] = useStoredState<Place[]>("weather:places", isPlaceList, []);

  const place = parsePlace(searchParams);
  const isSaved = place !== null && saved.some((item) => isSamePlace(item, place));
  const hasWrongAddress = place === null && searchParams.size > 0;

  function removePlace(removed: Place) {
    setSaved(saved.filter((item) => !isSamePlace(item, removed)));
  }

  return (
    <div className="weather-app">
      <PlaceSearch onSelect={(selected) => setSearchParams(placeToParams(selected))} />
      <SavedPlaces places={saved} onRemove={removePlace} />

      {hasWrongAddress && <p role="alert">This address doesn't contain a valid place.</p>}
      {!place && <p>Search for a place to see its weather.</p>}
      {place && (
        <main className="card">
          <div className="row">
            <h3>{place.name}</h3>
            <div>
              <button
                aria-pressed={isSaved}
                onClick={() => (isSaved ? removePlace(place) : setSaved([...saved, place]))}
              >
                {isSaved ? "★ Saved" : "☆ Save"}
              </button>
              <button onClick={() => setUnit(unit === "C" ? "F" : "C")}>
                Show °{unit === "C" ? "F" : "C"}
              </button>
            </div>
          </div>
          <WeatherPanel place={place} unit={unit} />
        </main>
      )}

      <footer className="hint">
        <a href="https://open-meteo.com/">Weather data by Open-Meteo.com</a> (
        <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>)
      </footer>
    </div>
  );
}

export default App;
