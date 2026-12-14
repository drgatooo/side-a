"use client";

import React from "react";

type ButtonVariant = "primary" | "secondary" | "ghost" | "icon";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  loading?: boolean;
  icon?: string;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-(--accent) text-(--accent-ink) border border-(--accent) hover:opacity-90 active:opacity-80 px-5 py-3 rounded-xl font-semibold",
  secondary:
    "bg-(--surface) text-(--foreground) border border-(--surface-border) hover:border-(--foreground)/50 px-4 py-2.5 rounded-xl font-medium",
  ghost:
    "bg-transparent text-(--foreground) hover:bg-(--foreground)/5 px-3 py-2 rounded-lg font-medium",
  icon:
    "bg-(--surface) text-(--foreground) border border-(--surface-border) hover:border-(--foreground)/50 p-1.5 rounded-lg",
};

export function Button({
  variant = "primary",
  loading = false,
  icon,
  children,
  className = "",
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${className}`}
      {...props}
    >
      {loading ? (
        <span className="material-symbols-rounded animate-spin text-[18px]">
          progress_activity
        </span>
      ) : icon ? (
        <span className="material-symbols-rounded text-[18px]" style={{fontVariationSettings: '"FILL" 1'}}>{icon}</span>
      ) : null}
      {children}
    </button>
  );
}
