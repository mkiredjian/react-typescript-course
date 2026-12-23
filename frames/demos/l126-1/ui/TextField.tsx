import { useId } from "react";
import type { ComponentProps } from "react";
import { cn } from "../lib/cn";

type Props = ComponentProps<"input"> & { label: string; error?: string };

function TextField({ label, error, className, ...rest }: Props) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block font-medium">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={error !== undefined}
        aria-describedby={error ? errorId : undefined}
        className={cn(
          "h-11 w-full rounded-lg border border-stone-500 bg-white px-3",
          error && "border-red-700",
        )}
        {...rest}
      />
      {error && (
        <p id={errorId} className="mt-1 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

export default TextField;
