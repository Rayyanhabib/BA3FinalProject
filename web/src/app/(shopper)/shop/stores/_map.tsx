"use client";

// A stylized map drawn in SVG (no map service). Pins sit at made-up spots per district, so it is a picture, not a real map.
import { useEffect, useRef } from "react";
import type { ShopStore } from "@/lib/types";
import { StoreTile, styles } from "../browse/_parts";

const SPOTS: Record<string, [number, number]> = {
  "Quan 1": [215, 235],
  "Quan 3": [150, 175],
  "Quan 5": [120, 330],
  "Quan 7": [270, 410],
  "Phu Nhuan": [120, 85],
};
function spot(s: ShopStore): [number, number] {
  const known = SPOTS[s.district];
  if (known) return [known[0] + (s.id % 3) * 14, known[1] + (s.id % 2) * 12];
  return [80 + ((s.id * 67) % 240), 70 + ((s.id * 113) % 360)];
}

export function StoreMap({ stores, selected, onSelect }: { stores: ShopStore[]; selected: number | null; onSelect: (id: number) => void }) {
  const cardRefs = useRef(new Map<number, HTMLLIElement>());

  useEffect(() => {
    if (selected === null) return;
    cardRefs.current.get(selected)?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  }, [selected]);

  return (
    <div>
      <div className={styles.mapWrap}>
        <svg className={styles.map} viewBox="0 0 400 500" role="group" aria-label="Map of stores. Each pin is a store.">
          <rect width="400" height="500" fill="var(--accent-soft)" />
          {/* river */}
          <path d="M-10 330 C80 290 130 380 210 350 S330 290 420 330 L420 380 C330 340 280 410 210 400 S70 340 -10 380 Z" fill="var(--surface)" opacity="0.75" />
          {/* blocks */}
          <g fill="var(--accent-tint)" opacity="0.7">
            <rect x="24" y="30" width="90" height="70" rx="18" />
            <rect x="150" y="30" width="110" height="60" rx="18" />
            <rect x="290" y="40" width="90" height="90" rx="18" />
            <rect x="30" y="140" width="80" height="100" rx="18" />
            <rect x="290" y="160" width="90" height="70" rx="18" />
            <rect x="40" y="430" width="120" height="50" rx="18" />
            <rect x="300" y="430" width="80" height="50" rx="18" />
          </g>
          <g fill="var(--accent-bright)" opacity="0.35">
            <circle cx="345" cy="285" r="30" />
            <circle cx="60" cy="270" r="22" />
          </g>
          {/* roads */}
          <g stroke="var(--surface)" strokeWidth="10" strokeLinecap="round" fill="none">
            <path d="M-10 120 L410 140" />
            <path d="M-10 250 L410 215" />
            <path d="M130 -10 L170 510" />
            <path d="M270 -10 L250 510" />
            <path d="M-10 470 L410 460" />
          </g>
          {stores.map((s) => {
            const [x, y] = spot(s);
            return (
              <g
                key={s.id}
                className={styles.mapPin}
                role="button"
                tabIndex={0}
                aria-pressed={selected === s.id}
                aria-label={`${s.name}, ${s.district}`}
                onClick={() => onSelect(s.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelect(s.id);
                  }
                }}
              >
                {/* larger invisible target for fingers */}
                <circle cx={x} cy={y - 14} r="28" fill="transparent" />
                <path className={styles.pinBody} d={`M${x} ${y} C${x - 22} ${y - 20} ${x - 20} ${y - 46} ${x} ${y - 46} S${x + 22} ${y - 20} ${x} ${y}Z`} />
                <circle cx={x} cy={y - 30} r="6" fill="var(--surface)" />
              </g>
            );
          })}
        </svg>
        <span className={styles.mapNote}>Sketch map, not to scale</span>
      </div>
      <ul className={styles.carousel} aria-label="Stores on the map">
        {stores.map((s, i) => (
          <li
            key={s.id}
            ref={(el) => {
              if (el) cardRefs.current.set(s.id, el);
              else cardRefs.current.delete(s.id);
            }}
          >
            <StoreTile store={s} index={i} current={selected === s.id} />
          </li>
        ))}
      </ul>
    </div>
  );
}
