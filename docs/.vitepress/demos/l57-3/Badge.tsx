import type { ComponentProps } from "react";

type BadgeProps = ComponentProps<"span"> & {
  color?: "green" | "red" | "gray";
};

function Badge({ color = "gray", className = "", ...rest }: BadgeProps) {
  return <span className={`badge badge-${color} ${className}`} {...rest} />;
}

export default Badge;
