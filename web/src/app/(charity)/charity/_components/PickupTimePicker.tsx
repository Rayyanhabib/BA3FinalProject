"use client";

import { suggestTimes } from "./times";
import { toLocalInput } from "./useLoad";
import styles from "./charity.module.css";

/** Suggested pickup times as chips (earliest first), plus a small input for another time inside the window. */
export function PickupTimePicker({
  start,
  end,
  value,
  onChange,
}: {
  start: string;
  end: string;
  value: string;
  onChange: (local: string) => void;
}) {
  const choices = suggestTimes(start, end);
  return (
    <div className="field" style={{ marginBottom: 0 }}>
      <p className={styles.label} id="pickup-time-label">
        Pickup time
      </p>
      <div className={styles.quick} role="group" aria-labelledby="pickup-time-label">
        {choices.map((c) => (
          <button key={c.value} type="button" className={styles.quickBtn} aria-pressed={value === c.value} onClick={() => onChange(c.value)}>
            {c.label}
          </button>
        ))}
      </div>
      <label htmlFor="pickup-time" className={styles.meta}>
        Other time
      </label>
      <input
        id="pickup-time"
        className={styles.smallInput}
        type="datetime-local"
        value={value}
        min={toLocalInput(start)}
        max={toLocalInput(end)}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
