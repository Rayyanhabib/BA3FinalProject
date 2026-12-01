"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

/**
 * Bar fixed to the bottom with a price on the left and the main action on the right. On phones it sits
 * above the tab bar. Rendered in the page body, so page transitions do not move it. Put `<div className="action-spacer" />`
 * at the end of the page so the last content is not hidden behind it.
 */
export function StickyActionBar({
  price,
  note,
  children,
}: {
  price?: React.ReactNode;
  note?: React.ReactNode;
  children: React.ReactNode;
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return createPortal(
    <div className="action-bar" role="region" aria-label="Checkout bar">
      <div className="action-bar-inner">
        <div className="action-price">
          {price}
          {note && <span className="action-note">{note}</span>}
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}
