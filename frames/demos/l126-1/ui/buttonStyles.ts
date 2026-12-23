import { cn } from "../lib/cn";

const variants = {
  primary: "bg-brand text-white hover:bg-brand-strong",
  secondary: "border border-line bg-white hover:bg-stone-100",
};

export type ButtonVariant = keyof typeof variants;

export function buttonStyles(variant: ButtonVariant = "primary") {
  return cn(
    "inline-flex h-11 cursor-pointer items-center justify-center rounded-lg px-4 font-semibold",
    "disabled:cursor-not-allowed disabled:opacity-50",
    variants[variant],
  );
}
