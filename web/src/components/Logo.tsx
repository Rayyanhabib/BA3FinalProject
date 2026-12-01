import Link from "next/link";
import { BRAND_NAME } from "@/lib/brand";

export type LogoVariant = "cream" | "orange" | "ink";
export type MarkRole = "shopper" | "store" | "charity";

const MARK_COLORS: Record<MarkRole, { bg: string; soft: string }> = {
  shopper: { bg: "var(--shopper)", soft: "var(--shopper-2)" },
  store: { bg: "var(--store)", soft: "var(--store-2)" },
  charity: { bg: "var(--charity)", soft: "var(--charity-2)" },
};

/**
 * Stacked wordmark: "Make", a tilted "That" pill, then "Two!" with a wavy underline.
 * `size` is the font size in px (the wordmark is about 2.4 times as tall). `variant`: cream (on cream or white),
 * orange (on a role-colored fill) or ink (on ink). `href={null}` renders it without a link.
 */
export function Wordmark({ size = 40, variant = "cream" }: { size?: number; variant?: LogoVariant }) {
  const cls = `logo${variant === "orange" ? " logo-on-orange" : variant === "ink" ? " logo-on-ink" : ""}`;
  return (
    <span className={cls} style={{ ["--logo-size" as string]: `${size}px` }} role="img" aria-label={BRAND_NAME}>
      <span className="make" aria-hidden="true">Make</span>
      <span className="that" aria-hidden="true">That</span>
      <span className="two" aria-hidden="true">
        Two<i>!</i>
        <svg viewBox="0 0 200 14" preserveAspectRatio="none" focusable="false">
          <path d="M3 8 Q 20 1 38 8 T 74 8 T 110 8 T 146 8 T 197 8" fill="none" strokeWidth="6" strokeLinecap="round" />
        </svg>
      </span>
    </span>
  );
}

/** App icon: two overlapping circles on a rounded square in the role color. `size` is the square's width in px. */
export function LogoMark({ role = "shopper", size = 40 }: { role?: MarkRole; size?: number }) {
  const c = MARK_COLORS[role];
  return (
    <svg className="logo-mark" width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <rect x="2" y="2" width="96" height="96" rx="26" fill={c.bg} stroke="var(--ink)" strokeWidth="3.5" />
      <circle cx="38" cy="50" r="24" fill={c.soft} stroke="var(--ink)" strokeWidth="3.5" />
      <circle cx="62" cy="50" r="24" fill="var(--cream)" stroke="var(--ink)" strokeWidth="3.5" />
    </svg>
  );
}

/**
 * Brand logo, linked home by default.
 * - `size`: wordmark font size in px (default 40).
 * - `variant`: "cream" | "orange" | "ink" (background it sits on).
 * - `mark`: show only the round icon (uses `role` for its color).
 * - `responsive`: icon on phones, wordmark from 768 px (used by the top bar).
 * - `href`: link target, or `null` for no link.
 */
export function Logo({
  href = "/",
  size = 40,
  variant = "cream",
  mark = false,
  responsive = false,
  role = "shopper",
}: {
  href?: string | null;
  size?: number;
  variant?: LogoVariant;
  mark?: boolean;
  responsive?: boolean;
  role?: MarkRole;
}) {
  const inner = mark ? (
    <LogoMark role={role} size={size} />
  ) : responsive ? (
    <>
      <LogoMark role={role} size={44} />
      <Wordmark size={size} variant={variant} />
    </>
  ) : (
    <Wordmark size={size} variant={variant} />
  );
  if (href === null) return <span className="logo-link">{inner}</span>;
  return (
    <Link href={href} className={`logo-link${responsive ? " logo-responsive" : ""}`} aria-label={`${BRAND_NAME} home`}>
      {inner}
    </Link>
  );
}
