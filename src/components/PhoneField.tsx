"use client";

import { formatPhoneBR, phoneDigits } from "@/lib/validations";

export function PhoneField({
  id = "telefone",
  name = "telefone",
  label = "Telefone *",
  required = false,
  value,
  defaultValue,
  onDigitsChange,
  className,
}: {
  id?: string;
  name?: string;
  label?: string;
  required?: boolean;
  value?: string;
  defaultValue?: string;
  onDigitsChange?: (digits: string) => void;
  className?: string;
}) {
  const digits = phoneDigits(value ?? defaultValue ?? "");

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-bold text-earth-800 mb-1.5">
        {label}
      </label>
      <input
        id={id}
        name={name}
        type="tel"
        inputMode="numeric"
        autoComplete="tel"
        required={required}
        maxLength={16}
        value={formatPhoneBR(digits)}
        title="Digite o DDD e o número (10 ou 11 dígitos)"
        placeholder="(64) 99999-9999"
        onChange={(e) => onDigitsChange?.(phoneDigits(e.target.value))}
        className={
          className ||
          "appearance-none block w-full px-4 py-3.5 border border-earth-300 placeholder-earth-400 text-earth-900 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 sm:text-sm bg-white transition-all shadow-sm"
        }
      />
    </div>
  );
}
