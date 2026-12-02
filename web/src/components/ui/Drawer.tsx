"use client";

import { startTransition, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "../icons";

/**
 * Panel that slides over the page from the right (420 px wide on desktop, full screen on phones) with a scrim.
 * Escape, the scrim and the Close button close it. Focus is trapped inside and the page behind does not scroll.
 */
export function Drawer({
  open,
  onClose,
  title,
  children,
  footer,
  width,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  /** Sticky bottom slot (totals, main action). It never scrolls away; the body scrolls on its own. */
  footer?: React.ReactNode;
  /** Panel width on desktop, any CSS length. Default "420px"; "480px" for detail panels. Phones are always full screen. */
  width?: string;
}) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  // Sequencing: wait ~80 ms after the press so the press animation reads first, then show the shell; mount the heavy
  // content in a transition once the slide-in has started, so it does not block the animation.
  const [shell, setShell] = useState(false);
  const [content, setContent] = useState(false);
  useEffect(() => {
    if (!open) {
      setShell(false);
      setContent(false);
      return;
    }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const t = window.setTimeout(() => {
      setShell(true);
      raf = requestAnimationFrame(() => startTransition(() => setContent(true)));
    }, reduce ? 0 : 80);
    return () => {
      window.clearTimeout(t);
      cancelAnimationFrame(raf);
    };
  }, [open]);

  // Dev-only safety net: warn once per check if something sticks out of the body's right edge.
  useEffect(() => {
    if (process.env.NODE_ENV === "production" || !content) return;
    const check = () => {
      const body = bodyRef.current;
      if (!body) return;
      const limit = body.getBoundingClientRect().right + 1;
      const bad = new Set<string>();
      body.querySelectorAll<HTMLElement>("*").forEach((el) => {
        const r = el.getBoundingClientRect();
        if (!r.width || r.right <= limit) return;
        // Content inside its own scroll or clip container is allowed to extend.
        for (let p = el.parentElement; p && p !== body; p = p.parentElement) {
          if (getComputedStyle(p).overflowX !== "visible") return;
        }
        bad.add(el.tagName.toLowerCase() + (el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\s+/).join(".") : ""));
      });
      if (bad.size) console.warn("Drawer content sticks out on the right:", [...bad].slice(0, 10).join(", "));
    };
    const t = window.setTimeout(check, 350);
    window.addEventListener("resize", check);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("resize", check);
    };
  }, [content]);

  useEffect(() => {
    if (!shell) return;
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key !== "Tab" || !panelRef.current) return;
      const targets = panelRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      const first = targets.item(0);
      const last = targets.item(targets.length - 1);
      if (!first || !last) return;
      const active = document.activeElement;
      if (e.shiftKey && (active === first || active === panelRef.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (active === last || active === panelRef.current)) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, [shell, onClose]);

  if (!shell || typeof document === "undefined") return null;
  return createPortal(
    <div className="drawer-scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="drawer" style={width ? ({ ["--drawer-w" as string]: width } as React.CSSProperties) : undefined} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} ref={panelRef}>
        <div className="drawer-head">
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
            <Icon name="close" size={18} />
            Close
          </button>
        </div>
        <div className="drawer-body" ref={bodyRef}>{content ? children : null}</div>
        {footer && content && <div className="drawer-footer">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}
