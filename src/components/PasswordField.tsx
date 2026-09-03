"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

type PasswordFieldProps = Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "type"
> & {
  label: string;
  labelExtra?: React.ReactNode;
};

export function PasswordField({
  label,
  labelExtra,
  id,
  className,
  onKeyDown,
  ...props
}: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <div className="flex justify-between items-center mb-1.5">
        <label htmlFor={id} className="block text-sm font-bold text-earth-800">
          {label}
        </label>
        {labelExtra}
      </div>
      <input
        id={id}
        type={visible ? "text" : "password"}
        className={className}
        {...props}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented) return;
          if (event.key !== "Enter") return;
          event.preventDefault();
          event.currentTarget.form?.requestSubmit();
        }}
      />
      <button
        type="button"
        onClick={() => setVisible((current) => !current)}
        className="absolute right-3 top-[38px] p-1 rounded-md text-earth-400 hover:text-earth-700 hover:bg-earth-100"
        aria-label={visible ? "Ocultar senha" : "Mostrar senha"}
        title={visible ? "Ocultar senha" : "Mostrar senha"}
      >
        {visible ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
      </button>
    </div>
  );
}
