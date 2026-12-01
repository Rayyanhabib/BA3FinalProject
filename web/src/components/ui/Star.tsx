export type StarKind = "burst8" | "star9";

// 100x100 viewBox. burst8: 8 points, outer radius 48, inner 37. star9: 9 points, outer 48, inner 28.
const POINTS: Record<StarKind, string> = {
  burst8:
    "50,2 64.2,15.8 83.9,16.1 84.2,35.8 98,50 84.2,64.2 83.9,83.9 64.2,84.2 50,98 35.8,84.2 16.1,83.9 15.8,64.2 2,50 15.8,35.8 16.1,16.1 35.8,15.8",
  star9:
    "50,2 59.6,23.7 80.9,13.2 74.2,36 97.3,41.7 77.6,54.9 91.6,74 68,71.4 66.4,95.1 50,78 33.6,95.1 32,71.4 8.4,74 22.4,54.9 2.7,41.7 25.8,36 19.1,13.2 40.4,23.7",
};

/** Decorative ink-outlined star. `color` is any CSS color or variable (default the active role color). `size` is px. */
export function Star({ kind = "burst8", color = "var(--role)", size = 64, className = "" }: { kind?: StarKind; color?: string; size?: number; className?: string }) {
  return (
    <svg className={`star ${className}`.trim()} width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <polygon points={POINTS[kind]} fill={color} stroke="var(--ink)" strokeWidth="3.5" strokeLinejoin="round" />
    </svg>
  );
}
