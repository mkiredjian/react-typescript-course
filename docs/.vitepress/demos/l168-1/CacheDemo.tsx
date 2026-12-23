import { useState } from "react";
import { getReload } from "./buildPlan";
import type { Change, Plan } from "./buildPlan";

function CacheDemo() {
  const [plan, setPlan] = useState<Plan>("together");
  const [change, setChange] = useState<Change>("app");
  const { files, total } = getReload(plan, change);

  return (
    <>
      <label>
        What did you change?{" "}
        <select value={change} onChange={(event) => setChange(event.target.value as Change)}>
          <option value="style">A color</option>
          <option value="app">The text of a button</option>
          <option value="react">The version of React</option>
        </select>
      </label>
      <br />
      <label>
        <input
          type="checkbox"
          checked={plan === "separate"}
          onChange={(event) => setPlan(event.target.checked ? "separate" : "together")}
        />{" "}
        React in its own file
      </label>
      <ul>
        {files.map(({ name, size, isReloaded }) => (
          <li key={name}>
            {isReloaded ? "⬇️ load" : "✅ keep"} {name} ({size} kB)
          </li>
        ))}
      </ul>
      <p role="status">A returning visitor loads {total} kB.</p>
    </>
  );
}

export default CacheDemo;
