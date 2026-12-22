import type { ComponentPropsWithoutRef, ElementType } from "react";

type TextProps<E extends ElementType> = {
  as?: E;
  size?: "small" | "large";
} & Omit<ComponentPropsWithoutRef<E>, "as" | "size">;

function Text<E extends ElementType = "p">({ as, size = "small", ...rest }: TextProps<E>) {
  const Component: ElementType = as ?? "p";
  return <Component style={{ fontSize: size === "large" ? "1.5rem" : "1rem" }} {...rest} />;
}

export default Text;
