import { useState } from "react";

function Clock() {
  return <p>Child rendered at {new Date().toLocaleTimeString()}</p>;
}

function RenderDemo() {
  const [count, setCount] = useState(0);

  return (
    <div>
      <button onClick={() => setCount(count + 1)}>Render the parent ({count})</button>
      <Clock />
    </div>
  );
}

export default RenderDemo;
