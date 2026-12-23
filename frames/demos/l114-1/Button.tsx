import type { ComponentProps } from "react";
import { clsx } from "clsx";
import styles from "./Button.module.css";

type Props = ComponentProps<"button"> & {
  variant?: "primary" | "secondary" | "danger";
  size?: "normal" | "large";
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
      className={clsx(
        styles.button,
        styles[variant],
        size === "large" && styles.large,
        className,
      )}
      {...rest}
    />
  );
}

export default Button;
