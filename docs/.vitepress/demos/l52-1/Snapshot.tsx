import { useState } from "react";

function Snapshot() {
  const [count, setCount] = useState(0);
  const [log, setLog] = useState("Press the button");

  function handleClick() {
    setCount(count + 1);
    setLog(`Directly after setCount, count is still ${count}`);
  }

  return (
    <div>
      <button onClick={handleClick}>Count: {count}</button>
      <p>{log}</p>
    </div>
  );
}

export default Snapshot;
