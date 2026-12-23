import { useId } from "react";
import type { ComponentProps } from "react";

type Props = ComponentProps<"input"> & { label: string; error?: string };

function TextField({ label, error, ...rest }: Props) {
  const id = useId();

  return (
    <div>
      <label htmlFor={id}>{label}</label>{" "}
      <input
        id={id}
        aria-invalid={error !== undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        {...rest}
      />
      <p className="error" id={`${id}-error`}>
        {error}
      </p>
    </div>
  );
}

export default TextField;
