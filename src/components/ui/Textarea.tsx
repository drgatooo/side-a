"use client";

import React from "react";

interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  showCount?: boolean;
}

export function Textarea({
  label,
  error,
  showCount = false,
  maxLength,
  value,
  id,
  className = "",
  ...props
}: TextareaProps) {
  const textareaId = id || props.name;
  const currentLength = typeof value === "string" ? value.length : 0;

  return (
    <div className="flex flex-col gap-1.5 w-full">
      {label && (
        <label
          htmlFor={textareaId}
          className="text-xs font-semibold tracking-wide text-(--foreground)/80"
        >
          {label}
        </label>
      )}
      <textarea
        id={textareaId}
        maxLength={maxLength}
        value={value}
        className={`w-full resize-none rounded-xl border border-(--surface-border) bg-(--surface) px-3.5 py-2.5 text-(--foreground) placeholder:text-(--foreground)/40 focus:border-(--foreground) focus:outline-none transition-colors ${
          error ? "border-red-500" : ""
        } ${className}`}
        {...props}
      />
      <div className="flex items-center justify-between gap-2">
        {error ? (
          <p className="text-xs text-red-500">{error}</p>
        ) : (
          <span />
        )}
        {showCount && maxLength !== undefined && (
          <span className="text-xs font-mono text-(--foreground)/60">
            {currentLength}/{maxLength}
          </span>
        )}
      </div>
    </div>
  );
}
