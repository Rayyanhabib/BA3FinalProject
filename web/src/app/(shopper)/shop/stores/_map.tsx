"use client";

// A stylized map of Indiana towns, drawn in SVG (no map service). It is a picture, not to scale.
import { useEffect, useRef } from "react";
import type { ShopStore } from "@/lib/types";
import { StoreTile, styles } from "../browse/_parts";

const SPOTS: Record<string, [number, number]> = {
  "West Lafayette": [120, 120],
  "Fort Wayne": [300, 100],
  Greencastle: [110, 270],
  Indianapolis: [230, 255],
  Bloomington: [190, 420],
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
          <rect width="400" height="500" fill="var(--cream)" />
          {/* river */}
          <path d="M-10 330 C80 290 130 380 210 350 S330 290 420 330 L420 380 C330 340 280 410 210 400 S70 340 -10 380 Z" fill="var(--role-2)" />
          {/* blocks */}
          <g fill="var(--line)">
            <rect x="24" y="30" width="90" height="70" rx="18" />
            <rect x="150" y="30" width="110" height="60" rx="18" />
            <rect x="290" y="40" width="90" height="90" rx="18" />
            <rect x="30" y="150" width="60" height="70" rx="18" />
            <rect x="300" y="170" width="80" height="70" rx="18" />
            <rect x="40" y="430" width="100" height="50" rx="18" />
            <rect x="300" y="430" width="80" height="50" rx="18" />
          </g>
          {/* roads */}
          <g stroke="var(--paper)" strokeWidth="10" strokeLinecap="round" fill="none">
            <path d="M-10 150 L410 165" />
            <path d="M-10 300 L410 240" />
            <path d="M160 -10 L190 510" />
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
                <circle cx={x} cy={y - 30} r="6" fill="var(--ink)" />
                <text className={styles.mapLabel} x={x} y={y + 16} textAnchor="middle">
                  {s.district}
                </text>
              </g>
            );
          })}
        </svg>
        <span className={styles.mapNote}>Not to scale</span>
      </div>
      <ul className={styles.carousel} aria-label="Stores on the map">
        {stores.map((s) => (
          <li
            key={s.id}
            ref={(el) => {
              if (el) cardRefs.current.set(s.id, el);
              else cardRefs.current.delete(s.id);
            }}
          >
            <StoreTile store={s} current={selected === s.id} />
          </li>
        ))}
      </ul>
    </div>
  );
}
