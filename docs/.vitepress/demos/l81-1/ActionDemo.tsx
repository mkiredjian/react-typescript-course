import { useState } from "react";
import Action from "./Action";

function ActionDemo() {
  const [count, setCount] = useState(0);

  return (
    <div>
      <Action label="To the React website" href="https://react.dev" />{" "}
      <Action label={`Clicked ${count} times`} onClick={() => setCount(count + 1)} />
    </div>
  );
}

export default ActionDemo;
