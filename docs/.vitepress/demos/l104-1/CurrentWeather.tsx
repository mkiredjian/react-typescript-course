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
