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
