"use client";

import { useEffect, useState } from "react";
import styles from "./confetti.module.css";

const COLORS = ["var(--role)", "var(--role-2)", "var(--ink)", "var(--role-deep)"];
const PIECES = 24;

/** A small burst of 24 pieces in the brand colors, once, for 1.2 seconds. Skipped when motion is reduced. */
export function Confetti() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setShow(true);
    const t = window.setTimeout(() => setShow(false), 1300);
    return () => window.clearTimeout(t);
  }, []);

  if (!show) return null;
  return (
    <div className={styles.burst} aria-hidden="true">
      {Array.from({ length: PIECES }, (_, i) => {
        const angle = (i / PIECES) * Math.PI * 2 + (i % 3) * 0.15;
        const dist = 90 + ((i * 37) % 70);
        return (
          <span
            key={i}
            className={styles.piece}
            style={
              {
                background: COLORS[i % COLORS.length],
                "--dx": `${Math.round(Math.cos(angle) * dist)}px`,
                "--dy": `${Math.round(Math.sin(angle) * dist - 40)}px`,
                "--rot": `${(i * 53) % 360}deg`,
              } as React.CSSProperties
            }
          />
        );
      })}
    </div>
  );
}
