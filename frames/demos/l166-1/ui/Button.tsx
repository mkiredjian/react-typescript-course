import type { ComponentProps } from "react";

const variants = {
  primary: "bg-brand text-white hover:bg-brand-strong",
  secondary: "border border-line bg-white hover:bg-slate-100",
  danger: "bg-red-700 text-white hover:bg-red-800",
};

type Props = ComponentProps<"button"> & { variant?: keyof typeof variants };

function Button({ variant = "secondary", type = "button", className = "", ...rest }: Props) {
  return (
    <button
      type={type}
      className={`inline-flex h-10 cursor-pointer items-center justify-center rounded-lg px-4 font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${className}`}
      {...rest}
    />
  );
}

export default Button;
