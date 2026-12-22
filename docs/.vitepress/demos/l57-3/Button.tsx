import type { ComponentProps } from "react";

type ButtonProps = ComponentProps<"button"> & {
  variant?: "primary" | "secondary" | "danger";
  isLoading?: boolean;
};

function Button({
  variant = "secondary",
  isLoading = false,
  disabled = false,
  type = "button",
  className = "",
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      className={`btn btn-${variant} ${className}`}
      {...rest}
    >
      {isLoading ? "Please wait..." : children}
    </button>
  );
}

export default Button;
