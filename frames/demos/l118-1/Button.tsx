import type { ComponentProps } from "react";
import { cn } from "./cn";

const variants = {
  primary: "bg-brand text-on-brand hover:bg-brand-strong",
  secondary: "border border-line bg-surface text-ink hover:bg-muted",
  ghost: "text-ink hover:bg-muted",
};

const sizes = {
  small: "h-9 px-3 text-sm",
  normal: "h-11 px-4",
};

type Props = ComponentProps<"button"> & {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
};

function Button({
  variant = "primary",
  size = "normal",
  type = "button",
  className,
  ...rest
}: Props) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg font-semibold transition-colors",
        "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand",
        "disabled:cursor-not-allowed disabled:opacity-60",
        variants[variant],
        sizes[size],
        className,
      )}
      {...rest}
    />
  );
}

export default Button;
