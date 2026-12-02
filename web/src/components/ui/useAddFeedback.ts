"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Short "added" feedback. Call `flash()` after an add; `added` is true for `ms` (default 900). Put
 * `data-added={added ? "true" : undefined}` on the button: the `.lcard-add` and `.add-feedback` styles pop it,
 * and `.lcard-add` swaps the + for a check mark.
 */
export function useAddFeedback(ms = 900) {
  const [added, setAdded] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const flash = useCallback(() => {
    window.clearTimeout(timer.current);
    setAdded(true);
    timer.current = window.setTimeout(() => setAdded(false), ms);
  }, [ms]);
  return { added, flash };
}
