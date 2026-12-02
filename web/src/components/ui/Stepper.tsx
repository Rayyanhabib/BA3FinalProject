"use client";

import { useState } from "react";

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
  // While editing, `draft` holds the typed digits (it may be empty); null means "show the value".
  const [draft, setDraft] = useState<string | null>(null);
  const clamp = (n: number) => Math.min(max, Math.max(min, n));

  function commit() {
    if (draft === null) return;
    const n = parseInt(draft, 10);
    setDraft(null);
    if (Number.isNaN(n)) return; // empty or invalid: keep the previous value
    const next = clamp(n);
    if (next !== value) onChange(next);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      commit();
    } else if (e.key === "Escape") {
      if (draft !== null) {
        e.preventDefault();
        e.stopPropagation();
        setDraft(null);
      }
    } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      const next = clamp(value + (e.key === "ArrowUp" ? 1 : -1));
      setDraft(null);
      if (next !== value) onChange(next);
    }
  }
  return (
    <div className={`stepper${size === "sm" ? " stepper-sm" : ""}`} role="group" aria-label={label}>
      <button type="button" aria-label={`Decrease ${label.toLowerCase()}`} disabled={disabled || value <= min} onClick={() => onChange(value - 1)}>
        −
      </button>
      <input
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        autoComplete="off"
        aria-label={label}
        disabled={disabled}
        className="stepper-input"
        value={draft ?? String(value)}
        maxLength={4}
        onFocus={(e) => e.currentTarget.select()}
        onChange={(e) => setDraft(e.target.value.replace(/\D/g, ""))}
        onBlur={commit}
        onKeyDown={onKeyDown}
      />
      <span className="sr-only" aria-live="polite">
        {label} {value}
      </span>
      <button type="button" aria-label={`Increase ${label.toLowerCase()}`} disabled={disabled || value >= max} onClick={() => onChange(value + 1)}>
        +
      </button>
    </div>
  );
}
