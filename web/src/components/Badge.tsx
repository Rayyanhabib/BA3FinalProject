"use client";

import { useEffect, useRef, useState } from "react";

/** Count badge for an icon button. It bumps (scale 1 to 1.25 to 1) when the count changes, never on first render. */
export function Badge({ count }: { count: number }) {
  const prev = useRef(count);
  const [bump, setBump] = useState(0);
  useEffect(() => {
    if (prev.current !== count) {
      prev.current = count;
      setBump((n) => n + 1);
    }
  }, [count]);
  if (count <= 0) return null;
  return (
    <span key={bump} className={`badge${bump > 0 ? " badge-bump" : ""}`}>
      {count}
    </span>
  );
}
