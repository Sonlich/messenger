import type { ButtonHTMLAttributes } from "react";
import cn from "classnames";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  loading?: boolean;
};

export const Button = ({
  className = "",
  loading = false,
  disabled,
  children,
  ...props
}: ButtonProps) => (
  <button
    {...props}
    disabled={disabled || loading}
    className={cn(
      "inline-flex h-11 items-center justify-center rounded-lg px-4",
      "bg-indigo-600 text-[15px] font-semibold text-white transition hover:bg-indigo-700",
      "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500",
      "disabled:cursor-not-allowed disabled:opacity-60",
      className,
    )}
  >
    {loading ? "Please wait…" : children}
  </button>
);
