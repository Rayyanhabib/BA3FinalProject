"use client";

import { useEffect, useState } from "react";
import styles from "./charity.module.css";

const COLORS = ["var(--charity)", "var(--charity-2)", "var(--butter)", "var(--shopper-2)", "var(--store)", "var(--ink)"];

type Piece = { left: number; drift: number; delay: number; spin: number; color: string };

/** A small burst of 24 pieces that falls for 1.2 seconds, once per `burst` value. Skipped when motion is reduced. */
export function Confetti({ burst }: { burst: number }) {
  const [pieces, setPieces] = useState<Piece[]>([]);

  useEffect(() => {
    if (!burst || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setPieces(
      Array.from({ length: 24 }, (_, i) => ({
        left: 20 + Math.random() * 60,
        drift: (Math.random() - 0.5) * 240,
        delay: Math.random() * 120,
        spin: (Math.random() - 0.5) * 720,
        color: COLORS[i % COLORS.length],
      })),
    );
    const t = window.setTimeout(() => setPieces([]), 1300);
    return () => window.clearTimeout(t);
  }, [burst]);

  if (!pieces.length) return null;
  return (
    <div className={styles.confetti} aria-hidden="true">
      {pieces.map((p, i) => (
        <span
          key={i}
          style={
            {
              left: `${p.left}%`,
              background: p.color,
              animationDelay: `${p.delay}ms`,
              "--dx": `${p.drift}px`,
              "--rot": `${p.spin}deg`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
