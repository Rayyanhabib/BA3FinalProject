"use client";

import { useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { SectionHeader } from "./SectionHeader";

export interface CarouselControls {
  prev: () => void;
  next: () => void;
}

/**
 * Horizontal scroll-snap track (swipe on phones, hidden scrollbar, 16 px gap, 16 px top padding so stickers are not
 * clipped). Each child is one slide, about 220 px wide.
 * - Pass `title` (and optionally `seeAllHref`) to render a `SectionHeader` whose arrows scroll the track by one card
 *   and enable or disable from the scroll position.
 * - Or pass `controlsRef` to get `{ prev, next }` and wire your own buttons.
 */
export function Carousel({
  children,
  ariaLabel,
  title,
  seeAllHref,
  controlsRef,
}: {
  children: React.ReactNode;
  ariaLabel: string;
  title?: string;
  seeAllHref?: string;
  controlsRef?: React.Ref<CarouselControls>;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const update = useCallback(() => {
    const el = track.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  const scrollByCard = useCallback((dir: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    const card = el.firstElementChild as HTMLElement | null;
    const step = card ? card.offsetWidth + 16 : el.clientWidth * 0.8;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * step, behavior: reduce ? "auto" : "smooth" });
  }, []);

  useImperativeHandle(controlsRef, () => ({ prev: () => scrollByCard(-1), next: () => scrollByCard(1) }), [scrollByCard]);

  useEffect(() => {
    update();
    const el = track.current;
    if (!el) return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [update, children]);

  return (
    <section aria-label={ariaLabel}>
      {title && (
        <SectionHeader
          title={title}
          seeAllHref={seeAllHref}
          onPrev={() => scrollByCard(-1)}
          onNext={() => scrollByCard(1)}
          canPrev={canPrev}
          canNext={canNext}
        />
      )}
      <div className="carousel" ref={track} onScroll={update}>
        {children}
      </div>
    </section>
  );
}
