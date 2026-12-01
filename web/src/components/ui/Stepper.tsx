"use client";

import { useId } from "react";

/** Quantity stepper: minus, value, plus. Both buttons are 44 px. */
export function Stepper({
  value,
  onChange,
  min = 0,
  max = 99,
  label = "Quantity",
  disabled,
}: {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  label?: string;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div className="stepper" role="group" aria-label={label}>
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
