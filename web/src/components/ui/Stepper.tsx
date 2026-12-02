"use client";

import { useId } from "react";

/** Quantity stepper: minus, value, plus. Fixed size: `size` "md" is 128 px wide (40 px buttons), "sm" 112 px (32 px buttons, for carts and lists). */
export function Stepper({
  value,
  onChange,
  min = 0,
  max = 99,
  label = "Quantity",
  disabled,
  size = "md",
}: {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  label?: string;
  disabled?: boolean;
  size?: "md" | "sm";
}) {
  const id = useId();
  return (
    <div className={`stepper${size === "sm" ? " stepper-sm" : ""}`} role="group" aria-label={label}>
      <button type="button" aria-label={`Decrease ${label.toLowerCase()}`} disabled={disabled || value <= min} onClick={() => onChange(value - 1)}>
        −
      </button>
      <output id={id} aria-live="polite">
        {value}
      </output>
      <button type="button" aria-label={`Increase ${label.toLowerCase()}`} disabled={disabled || value >= max} onClick={() => onChange(value + 1)}>
        +
      </button>
    </div>
  );
}
