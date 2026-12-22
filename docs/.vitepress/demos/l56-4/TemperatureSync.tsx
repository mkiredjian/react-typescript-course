import { useState } from "react";

type Unit = "celsius" | "fahrenheit";

const convert = (text: string, to: Unit): string => {
  if (text.trim() === "" || Number.isNaN(Number(text))) return "";
  const value = Number(text);
  const result = to === "celsius" ? ((value - 32) * 5) / 9 : (value * 9) / 5 + 32;
  return String(Math.round(result * 10) / 10);
};

function TemperatureSync() {
  const [text, setText] = useState("20");
  const [unit, setUnit] = useState<Unit>("celsius");

  const celsius = unit === "celsius" ? text : convert(text, "celsius");
  const fahrenheit = unit === "fahrenheit" ? text : convert(text, "fahrenheit");

  function handleChange(newText: string, newUnit: Unit) {
    setText(newText);
    setUnit(newUnit);
  }

  return (
    <div>
      <label>
        Celsius{" "}
        <input value={celsius} onChange={(e) => handleChange(e.target.value, "celsius")} />
      </label>{" "}
      <label>
        Fahrenheit{" "}
        <input
          value={fahrenheit}
          onChange={(e) => handleChange(e.target.value, "fahrenheit")}
        />
      </label>
    </div>
  );
}

export default TemperatureSync;
