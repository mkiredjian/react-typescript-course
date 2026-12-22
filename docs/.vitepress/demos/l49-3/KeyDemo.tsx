import { useState } from "react";

function KeyDemo() {
  const [names, setNames] = useState(["Anna", "Ben", "Carla"]);

  return (
    <div>
      <button onClick={() => setNames(names.slice(1))}>Remove first</button>
      <button onClick={() => setNames(["Anna", "Ben", "Carla"])}>Reset</button>

      <h4>key = index (wrong)</h4>
      {names.map((name, index) => (
        <p key={index}>
          {name} <input aria-label={`Note for ${name}, index`} />
        </p>
      ))}

      <h4>key = name (correct)</h4>
      {names.map((name) => (
        <p key={name}>
          {name} <input aria-label={`Note for ${name}, name`} />
        </p>
      ))}
    </div>
  );
}

export default KeyDemo;
