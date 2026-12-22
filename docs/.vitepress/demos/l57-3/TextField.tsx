import { useId } from "react";
import type { ComponentProps } from "react";

type TextFieldProps = Omit<ComponentProps<"input">, "id"> & {
  label: string;
  error?: string;
  hint?: string;
};

function TextField({ label, error, hint, ...rest }: TextFieldProps) {
  const id = useId();
  const message = error ?? hint;

  return (
    <div>
      <label htmlFor={id}>{label}</label>
      <br />
      <input
        id={id}
        aria-invalid={error !== undefined}
        aria-describedby={message ? `${id}-message` : undefined}
        {...rest}
      />
      {message && (
        <p id={`${id}-message`} className={error ? "error" : "hint"}>
          {message}
        </p>
      )}
    </div>
  );
}

export default TextField;
