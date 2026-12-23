import type { ComponentProps } from "react";
import { cn } from "../lib/cn";
import { buttonStyles } from "./buttonStyles";
import type { ButtonVariant } from "./buttonStyles";

type Props = ComponentProps<"button"> & { variant?: ButtonVariant };

function Button({ variant = "primary", type = "button", className, ...rest }: Props) {
  return <button type={type} className={cn(buttonStyles(variant), className)} {...rest} />;
}

export default Button;
