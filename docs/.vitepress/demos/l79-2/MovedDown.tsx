import { useState } from "react";
import SlowPart from "./SlowPart";

function TextField() {
  const [text, setText] = useState("");
  return (
    <label>
      Fast typing{" "}
      <input value={text} onChange={(event) => setText(event.target.value)} />
    </label>
  );
}

function MovedDown() {
  return (
    <div>
      <TextField />
      <SlowPart />
    </div>
  );
}

export default MovedDown;
