"use client";

import { useEffect, useId, useRef, useState } from "react";
import { commitAfterPaint } from "./commitAfterPaint";

export interface SegmentOption<T extends string = string> {
  value: T;
  label: string;
  icon?: React.ReactNode;
}

/**
 * Segmented switch with a sliding active pill that travels to the chosen option with a springy gel feel
 * (CSS only; no movement under reduced motion, only the color change). Options share the width equally.
 * Keyboard: arrow keys, Home and End move and select inside the group; Tab enters and leaves it.
 */
export function SegmentedControl<T extends string = string>({
  options,
  value,
  onChange,
  ariaLabel,
  size = "md",
}: {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  size?: "sm" | "md";
}) {
  const uid = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  // The pill moves at once (local value); the parent change, which may re-render a long list, commits after paint.
  const [local, setLocal] = useState(value);
  useEffect(() => setLocal(value), [value]);
  const index = Math.max(0, options.findIndex((o) => o.value === local));
  const [moving, setMoving] = useState(false);
  // The stretch keyframe replays when the selection changes after the first render.
  const first = useRef(true);
  const [gel, setGel] = useState(0);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setGel((n) => n + 1);
    setMoving(true);
    const t = window.setTimeout(() => setMoving(false), 560);
    return () => window.clearTimeout(t);
  }, [index]);

  function select(v: T) {
    if (v === local) return;
    setLocal(v);
    commitAfterPaint(() => onChange(v));
  }

  function move(to: number) {
    const next = (to + options.length) % options.length;
    select(options[next].value);
    refs.current[next]?.focus();
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      move(index + 1);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      move(index - 1);
    } else if (e.key === "Home") {
      e.preventDefault();
      move(0);
    } else if (e.key === "End") {
      e.preventDefault();
      move(options.length - 1);
    }
  }

  return (
    <div
      className={`seg seg-${size}`}
      role="radiogroup"
      aria-label={ariaLabel}
      onKeyDown={onKeyDown}
      style={{ ["--n" as string]: options.length, ["--i" as string]: index } as React.CSSProperties}
    >
      <span className={`seg-pill${moving ? " is-moving" : ""}`} aria-hidden="true">
        <span key={gel} className={`seg-gel${gel > 0 ? " is-moving" : ""}`} />
      </span>
      {options.map((o, i) => (
        <button
          key={o.value}
          id={`${uid}-${i}`}
          ref={(el) => {
            refs.current[i] = el;
          }}
          type="button"
          role="radio"
          aria-checked={i === index}
          tabIndex={i === index ? 0 : -1}
          className="seg-option"
          onClick={() => select(o.value)}
        >
          {o.icon}
          <span>{o.label}</span>
        </button>
      ))}
    </div>
  );
}
