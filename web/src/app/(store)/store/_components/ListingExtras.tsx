"use client";

import { useState } from "react";
import styles from "./store.module.css";

export const DESCRIPTION_MAX = 140;
const INCLUDES_MAX = 8;

/** Optional one or two sentences, up to 140 characters, with a counter. */
export function DescriptionField({ id, value, onChange }: { id: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="field">
      <label htmlFor={id}>Description (optional)</label>
      <textarea id={id} rows={3} maxLength={DESCRIPTION_MAX} value={value} onChange={(e) => onChange(e.target.value)} aria-describedby={`${id}-count`} />
      <p id={`${id}-count`} className={styles.counter}>{value.length} / {DESCRIPTION_MAX}</p>
    </div>
  );
}

/** Optional list of short items for a combo, such as "2 croissants". Add and remove one at a time. */
export function IncludesEditor({ id, value, onChange }: { id: string; value: string[]; onChange: (v: string[]) => void }) {
  const [text, setText] = useState("");

  function add() {
    const t = text.trim();
    if (!t || value.length >= INCLUDES_MAX) return;
    onChange([...value, t]);
    setText("");
  }

  return (
    <div className="field">
      <label htmlFor={id}>What is included (optional)</label>
      {value.length > 0 && (
        <ul className={styles.includeList}>
          {value.map((v, i) => (
            <li key={`${v}-${i}`}>
              <span>{v}</span>
              <button type="button" className={styles.removeBtn} aria-label={`Remove ${v}`} onClick={() => onChange(value.filter((_, j) => j !== i))}>×</button>
            </li>
          ))}
        </ul>
      )}
      <div className={styles.addRow}>
        <input
          id={id}
          type="text"
          maxLength={40}
          placeholder="2 croissants"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
        />
        <button type="button" className="btn btn-secondary btn-sm" onClick={add} disabled={!text.trim() || value.length >= INCLUDES_MAX}>Add</button>
      </div>
    </div>
  );
}
