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
