import { useId, useState } from "react";

function PasswordField() {
  const id = useId();
  const [value, setValue] = useState("");
  const isTooShort = value.length > 0 && value.length < 8;

  return (
    <div>
      <label htmlFor={`${id}-input`}>Password</label>{" "}
      <input
        id={`${id}-input`}
        type="password"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        aria-describedby={`${id}-hint`}
        aria-invalid={isTooShort}
      />
      <p id={`${id}-hint`} className={isTooShort ? "error" : "hint"}>
        At least 8 characters
      </p>
    </div>
  );
}

export default PasswordField;
