import { useId } from "react";
import type { ReactNode } from "react";

type ControlProps = {
  id: string;
  className: string;
  "aria-invalid": boolean;
  "aria-describedby": string | undefined;
};

type Props = {
  label: string;
  error?: string;
  children: (control: ControlProps) => ReactNode;
};

/** Connects a label and an error with any kind of input. */
function Field({ label, error, children }: Props) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div>
      <label htmlFor={id} className="mb-1 block font-medium">
        {label}
      </label>
      {children({
        id,
        className: `h-10 w-full rounded-lg border bg-white px-3 ${error ? "border-red-700" : "border-slate-500"}`,
        "aria-invalid": error !== undefined,
        "aria-describedby": error ? errorId : undefined,
      })}
      {error && (
        <p id={errorId} className="mt-1 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

export default Field;
