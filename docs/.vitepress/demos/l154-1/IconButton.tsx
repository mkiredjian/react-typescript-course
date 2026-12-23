import type { ComponentProps, ReactNode } from "react";

type Props = Omit<ComponentProps<"button">, "children" | "aria-label"> & {
  label: string;
  icon: ReactNode;
};

function IconButton({ label, icon, type = "button", ...rest }: Props) {
  return (
    <button type={type} aria-label={label} title={label} {...rest}>
      {icon}
    </button>
  );
}

export default IconButton;
