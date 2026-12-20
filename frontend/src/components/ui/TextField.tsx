import type { InputHTMLAttributes } from "react";
import { fieldFocus } from "./styles";
import cn from "classnames";

type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label: string;
  hint?: string;
  error?: string;
};

export const TextField = ({
  id,
  label,
  hint,
  error,
  ...props
}: TextFieldProps) => {
  const description = error ?? hint;
  const descriptionId = `${id}-hint`;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-slate-700">
        {label}
      </label>
      <input
        id={id}
        {...props}
        aria-invalid={Boolean(error)}
        aria-describedby={description ? descriptionId : undefined}
        className={cn(
          "h-11 rounded-lg border bg-white px-3.5 text-[15px] text-slate-900",
          error ? "border-red-500" : "border-slate-300",
          fieldFocus,
        )}
      />
      {description && (
        <span
          id={descriptionId}
          className={cn("text-xs", error ? "text-red-700" : "text-slate-600")}
        >
          {description}
        </span>
      )}
    </div>
  );
};
