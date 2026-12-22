# Lesson 104: Project 2, a weather app

Module 8, final project. You build an app with real data from a public API, with a search, saved places and good error handling.

<LiveDemo name="l104-1/WeatherDemo" />

This is the finished app. The weather is real. Search for your city, save it, change the unit, and write `/?name=Nowhere&lat=900&lon=0` into the address field.

## 1. Requirements

- Search for a place. Suggestions appear while the user is typing.
- Show the current weather and the next five days.
- The chosen place is in the address, so it can be shared.
- Show the weather at the user's own position.
- Save favorite places in the browser.
- Switch between °C and °F.
- Handle loading, "nothing found", errors, and wrong addresses.

**Try to build it yourself first.** Start with one fixed city and only the current temperature. Then compare.

## 2. The API

We use [Open-Meteo](https://open-meteo.com/). It needs **no key**, and it allows requests from the browser (CORS). It is free for non-commercial use, which includes learning, with fewer than 10,000 requests per day. In return, the app must show a link to Open-Meteo.

Two requests are necessary, because the weather needs coordinates and not a name:

```text
"Yerevan" ──► geocoding-api.open-meteo.com/v1/search   ──► 40.18, 44.51
40.18, 44.51 ──► api.open-meteo.com/v1/forecast        ──► the weather
```

**Look at the real answers before you write types.** Open this address in your browser:

```text
https://geocoding-api.open-meteo.com/v1/search?name=Yerevan&count=1
```

```json
{
  "results": [
    {
      "id": 616052,
      "name": "Yerevan",
      "latitude": 40.17765,
      "longitude": 44.5126,
      "country": "Armenia",
      "admin1": "Yerevan"
    }
  ],
  "generationtime_ms": 0.1
}
```

(Some fields are left out here.) Now try a name that doesn't exist, `name=qqqqzzzz`:

```json
{ "generationtime_ms": 0.07 }
```

There is no empty list. **The field `results` is missing completely.** The documentation doesn't mention this clearly. If you write the type from the first answer only, your app crashes with the first typing mistake of a user.

## 3. Architecture

```text
App                       reads the place from the address, owns the unit
├── PlaceSearch           text field, suggestions, "My location"
├── SavedPlaces           the favorites
└── WeatherPanel          loading, errors, data
    ├── CurrentWeather
    └── Forecast
```

Where does each piece of data live?

| Data | Where? | Why? |
| --- | --- | --- |
| The chosen place | Address | It can be shared, and Back works |
| Weather, suggestions | TanStack Query | Data from a server |
| Favorites, unit | State and `localStorage` | They belong to this browser |
| The text in the search field | State in `PlaceSearch` | Nobody else needs it |
| Temperatures in °F | **Calculated** | The same data in another form |

This table is the most important step. Each kind of data has a different tool, and nothing is stored twice.

## 4. Folder structure

```powershell
npm create vite@latest weather -- --template react-ts
cd weather
npm install react-router @tanstack/react-query
```

```text
src/
├── main.tsx
├── app.css
├── App.tsx
├── CurrentWeather.tsx
├── Forecast.tsx
├── PlaceSearch.tsx
├── SavedPlaces.tsx
├── WeatherPanel.tsx
├── http.ts               one request, with a timeout
├── places.ts             places: types, search, address
├── weather.ts            weather: types, request, texts
├── units.ts              °C and °F
├── useDebouncedValue.ts
└── useStoredState.ts     state that is saved in the browser
```

## 5. Implementation

### Step 1: requests

```ts
// src/http.ts
export async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const timeout = AbortSignal.timeout(8000);
  const response = await fetch(url, {
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  });
  if (!response.ok) throw new Error(`Request failed (${response.status})`);
  return response.json();
}
```

This time there is no practice server. It is the real `fetch`.

### Step 2: places

```ts
// src/places.ts
import { queryOptions } from "@tanstack/react-query";
import { getJson } from "./http";

export type Place = { name: string; latitude: number; longitude: number };
export type FoundPlace = Place & { id: number; region: string };

type ApiPlace = {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  country?: string;
  admin1?: string;
};

type ApiAnswer = { results?: ApiPlace[] };

export const MIN_LETTERS = 2;

export function placesQuery(text: string) {
  return queryOptions({
    queryKey: ["places", text],
    queryFn: async ({ signal }): Promise<FoundPlace[]> => {
      const params = new URLSearchParams({ name: text, count: "5", language: "en" });
      const url = `https://geocoding-api.open-meteo.com/v1/search?${params}`;
      const { results = [] } = await getJson<ApiAnswer>(url, signal);

      return results.map((item) => ({
        id: item.id,
        name: item.name,
        latitude: item.latitude,
        longitude: item.longitude,
        region: [item.admin1, item.country].filter(Boolean).join(", "),
      }));
    },
    enabled: text.length >= MIN_LETTERS,
    staleTime: Infinity,
  });
}

// ---- The place in the address: ?name=Yerevan&lat=40.18&lon=44.51 ----

export function placeToParams(place: Place): URLSearchParams {
  return new URLSearchParams({
    name: place.name,
    lat: place.latitude.toFixed(2),
    lon: place.longitude.toFixed(2),
  });
}

function parseNumber(text: string | null, limit: number): number | null {
  if (text === null || text.trim() === "") return null;
  const value = Number(text);
  return Math.abs(value) <= limit ? value : null;
}

export function parsePlace(params: URLSearchParams): Place | null {
  const latitude = parseNumber(params.get("lat"), 90);
  const longitude = parseNumber(params.get("lon"), 180);
  if (latitude === null || longitude === null) return null;
  return { name: params.get("name") || "Unknown place", latitude, longitude };
}
```

**Line by line:**

1. `ApiAnswer` describes the answer of the server, and `FoundPlace` is **our** type. The rest of the app never sees names like `admin1`. If we change the API one day, only this file changes (Lesson 44).
2. `results?` with a question mark, and `= []` when we read it. This is the missing field from above.
3. `.filter(Boolean)` removes missing parts, so there is no text like "undefined, Armenia".
4. `staleTime: Infinity`: cities don't move.
5. `parseNumber` checks for `null` **before** `Number(...)`, because `Number(null)` is `0`. Without this line, an address without `lat` would show the weather in the ocean near Africa.
6. `Math.abs(NaN) <= 90` is `false`, so text like `abc` also gives `null`.
7. `toFixed(2)` is about one kilometer. That is enough for the weather. And if a user shares the link to their own position, it doesn't contain their exact house.

### Step 3: the weather

The API sends the days as **columns**, but we want to show **rows**:

```json
{
  "time": ["2026-12-22", "2026-12-23"],
  "temperature_2m_max": [3.1, 4.8],
  "temperature_2m_min": [-4.2, -2.9]
}
```

```ts
// src/weather.ts
import { queryOptions } from "@tanstack/react-query";
import { getJson } from "./http";
import type { Place } from "./places";

export type Day = {
  date: string;
  code: number;
  max: number;
  min: number;
  rainChance: number | null;
};

export type Weather = {
  temperature: number;
  feelsLike: number;
  humidity: number;
  wind: number;
  code: number;
  isDay: boolean;
  days: Day[];
};

export type ApiWeather = {
  current: {
    temperature_2m: number;
    apparent_temperature: number;
    relative_humidity_2m: number;
    wind_speed_10m: number;
    weather_code: number;
    is_day: number;
  };
  daily: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_probability_max: (number | null)[];
  };
};

export function toWeather({ current, daily }: ApiWeather): Weather {
  return {
    temperature: current.temperature_2m,
    feelsLike: current.apparent_temperature,
    humidity: current.relative_humidity_2m,
    wind: current.wind_speed_10m,
    code: current.weather_code,
    isDay: current.is_day === 1,
    days: daily.time.map((date, index) => ({
      date,
      code: daily.weather_code[index],
      max: daily.temperature_2m_max[index],
      min: daily.temperature_2m_min[index],
      rainChance: daily.precipitation_probability_max[index],
    })),
  };
}

export function weatherQuery({ latitude, longitude }: Place) {
  return queryOptions({
    queryKey: ["weather", latitude, longitude],
    queryFn: async ({ signal }) => {
      const params = new URLSearchParams({
        latitude: String(latitude),
        longitude: String(longitude),
        current:
          "temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,is_day",
        daily:
          "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
        forecast_days: "5",
        timezone: "auto",
      });
      const url = `https://api.open-meteo.com/v1/forecast?${params}`;
      return toWeather(await getJson<ApiWeather>(url, signal));
    },
    staleTime: 10 * 60_000,
    retry: 1,
  });
}

// Each entry is valid up to the given code of the weather service
const descriptions = [
  { upTo: 0, text: "Clear sky", icon: "☀️" },
  { upTo: 2, text: "Partly cloudy", icon: "⛅" },
  { upTo: 3, text: "Cloudy", icon: "☁️" },
  { upTo: 48, text: "Fog", icon: "🌫️" },
  { upTo: 57, text: "Drizzle", icon: "🌦️" },
  { upTo: 67, text: "Rain", icon: "🌧️" },
  { upTo: 77, text: "Snow", icon: "🌨️" },
  { upTo: 82, text: "Rain showers", icon: "🌧️" },
  { upTo: 86, text: "Snow showers", icon: "🌨️" },
  { upTo: 99, text: "Thunderstorm", icon: "⛈️" },
];

export function describeWeather(code: number, isDay = true) {
  const found = descriptions.find((item) => code <= item.upTo);
  const { text, icon } = found ?? { text: "Unknown", icon: "❔" };
  return { text, icon: code === 0 && !isDay ? "🌙" : icon };
}

const weekday = new Intl.DateTimeFormat("en", { weekday: "short", timeZone: "UTC" });

export function getWeekday(date: string): string {
  return weekday.format(new Date(date));
}
```

**What to notice:**

- `toWeather` is a pure function without a request, so it is easy to test.
- The query key contains the coordinates and **not** the unit. We come back to this in step 4.
- `staleTime` is ten minutes. The weather doesn't change every second, and we want to be polite to a free service.
- `timezone: "auto"` means: the days begin at midnight **in the chosen city**, not in Greenwich.

**A famous trap with dates:** `new Date("2026-12-22")` means midnight in **UTC**. In New York it is still December 21 at that moment, so without `timeZone: "UTC"`, American users would see the wrong day. You would not notice this bug in Yerevan or Beirut.

### Step 4: units

```ts
// src/units.ts
export type Unit = "C" | "F";

export function formatTemperature(celsius: number, unit: Unit): string {
  const value = unit === "C" ? celsius : (celsius * 9) / 5 + 32;
  return `${Math.round(value)}°`;
}
```

The API could also send Fahrenheit. But then each change of the unit would need a new request. The calculation is one line and works immediately, also without internet.

### Step 5: two hooks

```ts
// src/useDebouncedValue.ts
import { useEffect, useState } from "react";

export function useDebouncedValue<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}
```

```ts
// src/useStoredState.ts
import { useState } from "react";

function load<T>(key: string, isValid: (value: unknown) => value is T, fallback: T): T {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? "null");
    return isValid(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

export function useStoredState<T>(
  key: string,
  isValid: (value: unknown) => value is T,
  fallback: T,
) {
  const [value, setValue] = useState(() => load(key, isValid, fallback));

  function save(next: T) {
    setValue(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      // The storage is full or blocked. The app still works until it is closed.
    }
  }

  return [value, save] as const;
}
```

Data in `localStorage` also comes from outside. An old version of your app may have written another format. So the hook asks for a type guard, and uses the fallback if something is wrong.

### Step 6: the search

```tsx
// src/PlaceSearch.tsx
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
```

- The suggestions are normal buttons in a list. So the Tab key, Enter and screen readers work without extra code.
- `region` is important: there are many places with the name "Paris".
- The browser asks the user before it gives the position to a website. We ask only **after a click**. A question directly after opening a page is usually refused, and most browsers remember this answer.
- `geolocation` works only with `https://` and on `localhost`.

### Step 7: favorites

```tsx
// src/SavedPlaces.tsx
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
```

A favorite is a **link**, because it changes the address. Opening it in a new tab works for free.

### Step 8: showing the weather

```tsx
// src/CurrentWeather.tsx
import { formatTemperature } from "./units";
import type { Unit } from "./units";
import { describeWeather } from "./weather";
import type { Weather } from "./weather";

function CurrentWeather({ weather, unit }: { weather: Weather; unit: Unit }) {
  const { text, icon } = describeWeather(weather.code, weather.isDay);

  return (
    <div className="current">
      <span className="big-icon" aria-hidden="true">
        {icon}
      </span>
      <div>
        <strong className="temperature">{formatTemperature(weather.temperature, unit)}</strong>
        <div>{text}</div>
        <div className="hint">
          Feels like {formatTemperature(weather.feelsLike, unit)}, humidity {weather.humidity}%,
          wind {Math.round(weather.wind)} km/h
        </div>
      </div>
    </div>
  );
}

export default CurrentWeather;
```

```tsx
// src/Forecast.tsx
import { formatTemperature } from "./units";
import type { Unit } from "./units";
import { describeWeather, getWeekday } from "./weather";
import type { Day } from "./weather";

function Forecast({ days, unit }: { days: Day[]; unit: Unit }) {
  return (
    <ul className="forecast">
      {days.map((day, index) => {
        const { text, icon } = describeWeather(day.code);
        return (
          <li key={day.date}>
            <strong>{index === 0 ? "Today" : getWeekday(day.date)}</strong>
            <span role="img" aria-label={text}>
              {icon}
            </span>
            <span>
              {formatTemperature(day.max, unit)}{" "}
              <span className="hint">{formatTemperature(day.min, unit)}</span>
            </span>
            {day.rainChance !== null && <span className="hint">💧 {day.rainChance}%</span>}
          </li>
        );
      })}
    </ul>
  );
}

export default Forecast;
```

In `CurrentWeather` the text stands next to the icon, so the icon is hidden from screen readers. In `Forecast` there is only the icon, so it needs a name.

```tsx
// src/WeatherPanel.tsx
import { useQuery } from "@tanstack/react-query";
import CurrentWeather from "./CurrentWeather";
import Forecast from "./Forecast";
import type { Place } from "./places";
import type { Unit } from "./units";
import { weatherQuery } from "./weather";

function WeatherPanel({ place, unit }: { place: Place; unit: Unit }) {
  const { data, isPending, isFetching, refetch } = useQuery(weatherQuery(place));

  if (data) {
    return (
      <>
        <CurrentWeather weather={data} unit={unit} />
        <Forecast days={data.days} unit={unit} />
      </>
    );
  }
  if (isPending) return <p>Loading the weather...</p>;

  return (
    <p role="alert">
      The weather could not be loaded. Please check your connection.{" "}
      <button disabled={isFetching} onClick={() => refetch()}>
        {isFetching ? "Loading..." : "Try again"}
      </button>
    </p>
  );
}

export default WeatherPanel;
```

We ask for `data` first. If a later check in the background fails, the user still sees the last weather, and not an error (Lesson 96).

### Step 9: put everything together

```tsx
// src/App.tsx
import { useSearchParams } from "react-router";
import PlaceSearch from "./PlaceSearch";
import SavedPlaces from "./SavedPlaces";
import WeatherPanel from "./WeatherPanel";
import { parsePlace, placeToParams } from "./places";
import type { Place } from "./places";
import type { Unit } from "./units";
import { useStoredState } from "./useStoredState";
import "./app.css";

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
```

`place` isn't state. It is calculated from the address with each render. So the search, a favorite, the Back button and a shared link all work the same way.

```tsx
// main.tsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter } from "react-router";
import App from "./App";

const queryClient = new QueryClient();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
```

The demo on this page uses the small browser from Lesson 83 instead of `BrowserRouter`:

```tsx
// src/WeatherDemo.tsx
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import App from "./App";
import DemoBrowser from "./DemoBrowser";

const queryClient = new QueryClient();

function WeatherDemo() {
  return (
    <QueryClientProvider client={queryClient}>
      <DemoBrowser start="/?name=Yerevan&lat=40.18&lon=44.51">
        <App />
      </DemoBrowser>
    </QueryClientProvider>
  );
}

export default WeatherDemo;
```

### Step 10: a little style

```css
/* src/app.css */
.weather-app {
  display: grid;
  gap: 8px;
}

.plain-list,
.forecast {
  list-style: none;
  margin: 0;
  padding: 0;
}

.chip {
  display: inline-block;
  margin-right: 12px;
}

.current {
  display: flex;
  align-items: center;
  gap: 16px;
}

.big-icon {
  font-size: 56px;
  line-height: 1;
}

.temperature {
  font-size: 36px;
  line-height: 1.2;
}

.forecast {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(80px, 1fr));
  gap: 8px;
  margin-top: 16px;
}

.forecast li {
  display: grid;
  justify-items: center;
}
```

`auto-fit` with `minmax` puts as many days next to each other as there is space for. On a small phone, they continue in a second row.

## 6. Test it

```powershell
npm install --save-dev vitest jsdom msw @testing-library/react @testing-library/user-event
```

First the pure functions. They need no browser and no network:

```ts
// src/weather.test.ts
import { expect, it } from "vitest";
import { parsePlace, placeToParams } from "./places";
import { formatTemperature } from "./units";
import { describeWeather, getWeekday, toWeather } from "./weather";

it("changes columns into days", () => {
  const weather = toWeather({
    current: {
      temperature_2m: 3.4,
      apparent_temperature: 0.2,
      relative_humidity_2m: 80,
      wind_speed_10m: 5,
      weather_code: 3,
      is_day: 0,
    },
    daily: {
      time: ["2026-12-22", "2026-12-23"],
      weather_code: [3, 71],
      temperature_2m_max: [4, 1],
      temperature_2m_min: [-2, -6],
      precipitation_probability_max: [10, null],
    },
  });

  expect(weather.isDay).toBe(false);
  expect(weather.days[1]).toEqual({
    date: "2026-12-23",
    code: 71,
    max: 1,
    min: -6,
    rainChance: null,
  });
});

it.each([
  ["", null],
  ["name=X&lat=abc&lon=1", null],
  ["name=X&lat=900&lon=1", null],
  ["name=X&lon=1", null],
  ["name=X&lat=40.18&lon=44.51", { name: "X", latitude: 40.18, longitude: 44.51 }],
])("reads the place from the address %j", (address, expected) => {
  expect(parsePlace(new URLSearchParams(address))).toEqual(expected);
});

it("writes a place that can be read again", () => {
  const place = { name: "Mönchengladbach & Co", latitude: 51.19, longitude: 6.44 };
  expect(parsePlace(new URLSearchParams(placeToParams(place).toString()))).toEqual(place);
});

it("formats temperatures", () => {
  expect(formatTemperature(20, "F")).toBe("68°");
  expect(formatTemperature(-0.3, "C")).toBe("0°");
});

it("describes codes and days", () => {
  expect(describeWeather(0, false).icon).toBe("🌙");
  expect(describeWeather(63).text).toBe("Rain");
  expect(getWeekday("2026-12-22")).toBe("Tue");
});
```

`it.each` runs the same test with a table of examples, similar to `@ParameterizedTest` in JUnit.

Then the complete app, with MSW from Lesson 103:

```tsx
// src/App.test.tsx
// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse, http } from "msw/http";
import { setupServer } from "msw/node";
import { MemoryRouter } from "react-router";
import { afterAll, afterEach, beforeAll, expect, it } from "vitest";
import App from "./App";

const weatherUrl = "https://api.open-meteo.com/v1/forecast";
const placesUrl = "https://geocoding-api.open-meteo.com/v1/search";

const weather = {
  current: {
    temperature_2m: 3.4,
    apparent_temperature: 0.2,
    relative_humidity_2m: 80,
    wind_speed_10m: 5,
    weather_code: 3,
    is_day: 1,
  },
  daily: {
    time: ["2026-12-22"],
    weather_code: [71],
    temperature_2m_max: [4],
    temperature_2m_min: [-2],
    precipitation_probability_max: [10],
  },
};

const yerevan = {
  id: 1,
  name: "Yerevan",
  latitude: 40.17765,
  longitude: 44.5126,
  country: "Armenia",
};

const server = setupServer(
  http.get(weatherUrl, () => HttpResponse.json(weather)),
  http.get(placesUrl, ({ request }) => {
    const name = new URL(request.url).searchParams.get("name");
    return HttpResponse.json(name === "Yer" ? { results: [yerevan] } : {});
  }),
);

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
  localStorage.clear();
});
afterAll(() => server.close());

function openApp(address: string) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={[address]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

it("finds a place and shows its weather", async () => {
  const user = openApp("/");
  await user.type(screen.getByLabelText("Place"), "Yer");
  await user.click(await screen.findByRole("button", { name: "Yerevan Armenia" }));

  expect(await screen.findByText("Cloudy")).toBeDefined();
  expect(screen.getByRole("heading", { name: "Yerevan" })).toBeDefined();
});

it("says when a place doesn't exist", async () => {
  const user = openApp("/");
  await user.type(screen.getByLabelText("Place"), "qqqq");

  expect(await screen.findByText(/No place with the name "qqqq"/)).toBeDefined();
});

it("changes the unit without a new request", async () => {
  let requests = 0;
  server.events.on("request:start", () => {
    requests += 1;
  });
  const user = openApp("/?name=Yerevan&lat=40.18&lon=44.51");
  await screen.findByText("Cloudy");
  await user.click(screen.getByRole("button", { name: "Show °F" }));

  expect(screen.getAllByText("38°")).toHaveLength(1);
  expect(requests).toBe(1);
});

it("saves a place as a link", async () => {
  const user = openApp("/?name=Yerevan&lat=40.18&lon=44.51");
  await user.click(screen.getByRole("button", { name: "☆ Save" }));

  const link = screen.getByRole("link", { name: "Yerevan" });
  expect(link.getAttribute("href")).toBe("/?name=Yerevan&lat=40.18&lon=44.51");
});

it("explains a wrong address", () => {
  openApp("/?name=Nowhere&lat=900&lon=0");

  expect(screen.getByRole("alert").textContent).toContain("valid place");
});
```

**Also check by hand** what a test can't feel:

1. Turn on **Slow 4G** in the Network tab of the browser. Is there always a sign that something is happening?
2. Choose **Offline** and open another place. Is the message clear?
3. Use only the keyboard. Can you find and save a city?
4. Make the window very narrow.

## 7. Common bugs

| Problem | Cause |
| --- | --- |
| `Cannot read properties of undefined (reading 'map')` | `results` is missing when nothing was found |
| The weather of a place in the ocean | `Number(null)` is `0` |
| Wrong weekday for some users | `new Date("2026-12-22")` without `timeZone: "UTC"` |
| A request for each letter | No debouncing |
| A white page after an update of the app | Old data in `localStorage` without a check |
| "My location" doesn't work online | The page uses `http://` and not `https://` |

## 8. Improvements

1. **Easy:** show the sunrise and sunset. The variables of the API are called `sunrise` and `sunset`.
2. **Easy:** change the background color with the weather.
3. **Medium:** show the wind in miles per hour if the user has chosen °F.
4. **Medium:** a page `/compare` that shows the weather of all saved places next to each other. Hint: `useQueries`.
5. **Difficult:** show the temperature of the next 24 hours as a line. The API has `hourly=temperature_2m`, and SVG has `<polyline>`.
6. **Difficult:** with the arrow keys, the user can move through the suggestions. Look for the "combobox pattern" of the WAI-ARIA guide.

::: details Hint for improvement 4
```tsx
const results = useQueries({ queries: saved.map((place) => weatherQuery(place)) });
```

`results` is a list with one entry per place, each with its own `data` and `isPending`. The places that were already opened come from the cache.
:::

## What you have learned

- Look at real answers, also at the empty and the wrong ones, before you write types.
- Change foreign data into your own types in one place.
- Decide for each piece of data where it lives. Then most components become small.
- Everything from outside must be checked: the API, the address, and `localStorage`.

**Module 8 and Project 2 are complete.** In Module 9, you learn how large apps manage state that many components share: context, Redux Toolkit and Zustand.
