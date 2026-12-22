import { useState } from "react";
import type { ChangeEvent, KeyboardEvent } from "react";

function NameInput() {
  const [name, setName] = useState("");
  const [message, setMessage] = useState("Type your name and press Enter");

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    setName(event.target.value);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      setMessage(`Hello, ${name}!`);
    }
  }

  return (
    <div>
      <label>
        Name{" "}
        <input value={name} onChange={handleChange} onKeyDown={handleKeyDown} />
      </label>
      <p>{message}</p>
    </div>
  );
}

export default NameInput;
