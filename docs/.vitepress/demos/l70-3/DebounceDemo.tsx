import { useState } from "react";
import { useDebouncedValue } from "./useDebouncedValue";

function DebounceDemo() {
  const [text, setText] = useState("");
  const searchText = useDebouncedValue(text, 600);
  const isWaiting = text !== searchText;

  return (
    <div>
      <label>
        Search <input value={text} onChange={(event) => setText(event.target.value)} />
      </label>
      <p>{isWaiting ? "Waiting..." : `Search for: "${searchText}"`}</p>
    </div>
  );
}

export default DebounceDemo;
