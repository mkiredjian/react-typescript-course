import { useState } from "react";
import SlowPart from "./SlowPart";

function Original() {
  const [text, setText] = useState("");

  return (
    <div>
      <label>
        Slow typing{" "}
        <input value={text} onChange={(event) => setText(event.target.value)} />
      </label>
      <SlowPart />
    </div>
  );
}

export default Original;
