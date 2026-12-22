import { useRef } from "react";

function FocusInput() {
  const inputRef = useRef<HTMLInputElement>(null);

  function handleClick() {
    inputRef.current?.focus();
  }

  return (
    <div>
      <input ref={inputRef} aria-label="Name" placeholder="Your name" />
      <button onClick={handleClick}>Put the cursor in the field</button>
    </div>
  );
}

export default FocusInput;
