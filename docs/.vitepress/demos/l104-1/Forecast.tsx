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
