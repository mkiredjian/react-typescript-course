import { useState } from "react";

const MAX = 20;

function LimitedText() {
  const [text, setText] = useState("");

  return (
    <div>
      <label>
        Message{" "}
        <textarea
          value={text}
          onChange={(event) => setText(event.target.value.slice(0, MAX))}
        />
      </label>
      <p>{MAX - text.length} characters left</p>
    </div>
  );
}

export default LimitedText;
