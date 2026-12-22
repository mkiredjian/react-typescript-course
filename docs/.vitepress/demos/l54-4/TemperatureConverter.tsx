import { useState } from "react";

function TemperatureConverter() {
  const [celsius, setCelsius] = useState("");
  const fahrenheit = (Number(celsius) * 9) / 5 + 32;

  return (
    <div>
      <label>
        Celsius{" "}
        <input
          type="number"
          value={celsius}
          onChange={(event) => setCelsius(event.target.value)}
        />
      </label>
      <p>{celsius === "" ? "Type a temperature" : `${fahrenheit.toFixed(1)} °F`}</p>
    </div>
  );
}

export default TemperatureConverter;
