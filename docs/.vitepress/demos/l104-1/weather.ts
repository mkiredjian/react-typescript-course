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
