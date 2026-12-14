"use client";

import React from "react";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  icon?: string;
  error?: string;
}

export function Input({
  label,
  icon,
  error,
  id,
  className = "",
  ...props
}: InputProps) {
  const inputId = id || props.name;

  return (
    <div className="flex flex-col gap-1.5 w-full">
      {label && (
        <label
          htmlFor={inputId}
          className="text-xs font-semibold tracking-wide text-(--foreground)/80"
        >
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {icon && (
          <span className="material-symbols-rounded pointer-events-none absolute left-3 text-[18px] text-(--foreground)/50">
            {icon}
          </span>
        )}
        <input
          id={inputId}
          className={`w-full rounded-xl border border-(--surface-border) bg-(--surface) px-3.5 py-2.5 text-sm text-(--foreground) placeholder:text-(--foreground)/40 focus:border-(--foreground) focus:outline-none transition-colors ${
            icon ? "pl-10" : ""
          } ${error ? "border-red-500" : ""} ${className}`}
          {...props}
        />
      </div>
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}
