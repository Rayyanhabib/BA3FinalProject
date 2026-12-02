import { startTransition } from "react";

/**
 * Run an expensive state change after the control has started animating: wait for the next frame, then commit it
 * as a low-priority transition so a long list re-render does not block the animation.
 */
export function commitAfterPaint(fn: () => void): void {
  if (typeof window === "undefined") {
    fn();
    return;
  }
  requestAnimationFrame(() => startTransition(fn));
}
