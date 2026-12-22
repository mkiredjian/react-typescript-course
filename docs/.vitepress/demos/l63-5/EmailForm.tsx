import { useRef, useState } from "react";
import type { SubmitEvent } from "react";

function EmailForm() {
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    if (inputRef.current?.value.trim() === "") {
      setError("Please enter your email");
      inputRef.current.focus();
      return;
    }
    setError("");
  }

  return (
    <form onSubmit={handleSubmit}>
      <label>
        Email <input ref={inputRef} name="email" />
      </label>
      <button type="submit">Send</button>
      <p className="error">{error}</p>
    </form>
  );
}

export default EmailForm;
