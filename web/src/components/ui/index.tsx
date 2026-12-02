import Link from "next/link";
import { discountPct, formatMoney } from "@/lib/format";
import { Star } from "./Star";

export { Toast, ToastProvider, useToast } from "./Toast";
export { BottomSheet } from "./BottomSheet";
export { Stepper } from "./Stepper";
export { StickyActionBar } from "./StickyActionBar";
export { PageHeader } from "./PageHeader";
export { Star } from "./Star";
export type { StarKind } from "./Star";
export { DiscountSticker } from "./DiscountSticker";
export { Drawer } from "./Drawer";
export { SegmentedControl } from "./SegmentedControl";
export type { SegmentOption } from "./SegmentedControl";
export { CountUp } from "./CountUp";
export { useAddFeedback } from "./useAddFeedback";
export { SectionHeader } from "./SectionHeader";
export { Carousel } from "./Carousel";
export type { CarouselControls } from "./Carousel";
export { CategoryTile } from "./CategoryTile";
export { SearchCombobox } from "./SearchCombobox";
export type { SearchSuggestion, SuggestionType } from "./SearchCombobox";
export { ListingCard } from "./ListingCard";

type ButtonProps = {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  /** Full width. */
  block?: boolean;
  /** Shrink to the label (no minimum width), for toolbar controls such as Filters. */
  fit?: boolean;
  size?: "md" | "sm";
  children: React.ReactNode;
  href?: string;
} & React.ButtonHTMLAttributes<HTMLButtonElement>;

/** Round button, ink outline, at least 48 px tall (sm is 44 px), with a press state. Primary is filled with the role color. Pass `href` to render a link that looks the same. */
export function Button({ variant = "primary", block, fit, size = "md", href, children, className = "", type = "button", ...rest }: ButtonProps) {
  const cls = `btn btn-${variant}${block ? " btn-block" : ""}${fit ? " btn-fit" : ""}${size === "sm" ? " btn-sm" : ""} ${className}`.trim();
  if (href) {
    return (
      <Link href={href} className={cls}>
        {children}
      </Link>
    );
  }
  return (
    <button type={type} className={cls} {...rest}>
      {children}
    </button>
  );
}

/** Rounded card with a 2 px ink outline. `tone` fills it with the role colors (soft = second color). */
export function Card({
  title,
  children,
  footer,
  tone = "plain",
  as: Tag = "section",
  interactive,
  onOpen,
}: {
  title?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  tone?: "plain" | "soft" | "accent";
  as?: "section" | "article" | "div";
  /** Lifts and takes the role tint on hover (use for clickable cards). */
  interactive?: boolean;
  /** Makes the card a button that opens a panel (Enter and Space work). Implies `interactive`. */
  onOpen?: () => void;
}) {
  return (
    <Tag className={`card${tone === "plain" ? "" : ` card-${tone}`}${interactive || onOpen ? " card-hover" : ""}${onOpen ? " card-open" : ""}`}
      {...(onOpen
        ? {
            role: "button",
            tabIndex: 0,
            onClick: onOpen,
            onKeyDown: (e: React.KeyboardEvent) => {
              if (e.target !== e.currentTarget) return;
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onOpen();
              }
            },
          }
        : {})}
    >
      {title && <h2 className="card-title">{title}</h2>}
      <div className="card-body">{children}</div>
      {footer && <div className="card-footer">{footer}</div>}
    </Tag>
  );
}

/**
 * Big tile with an ink outline. Pass `role` to fill it with one role's color, or leave it paper. `image` is an optional photo URL (see web/src/lib/images.ts); give it empty `alt` as it is decorative.
 */
export function Tile({
  title,
  children,
  href,
  role,
  image,
  imageAlt = "",
}: {
  title: string;
  children?: React.ReactNode;
  href?: string;
  role?: "shopper" | "store" | "charity";
  image?: string;
  imageAlt?: string;
}) {
  const cls = `tile${role ? ` tile-${role}` : ""} press`;
  const inner = (
    <>
      <div className="tile-body">
        <h3>{title}</h3>
        {children && <p>{children}</p>}
      </div>
      {image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="tile-image" src={image} alt={imageAlt} loading="lazy" />
      )}
    </>
  );
  return href ? (
    <Link href={href} className={cls}>
      {inner}
    </Link>
  ) : (
    <div className={cls}>{inner}</div>
  );
}

/** Price (see `formatMoney`). With a regular price it shows the old price struck out and a discount badge. */
export function Price({ price, regular }: { price: number; regular?: number }) {
  const hasDiscount = regular !== undefined && regular > price;
  const pct = hasDiscount ? discountPct(regular, price) : 0;
  return (
    <span className="price">
      <span className="price-now">{formatMoney(price)}</span>
      {hasDiscount && (
        <>
          <del className="price-was">
            <span className="sr-only">Regular price </span>
            {formatMoney(regular)}
          </del>
          <span className="discount-badge">
            <span className="sr-only">Discount </span>-{pct}%
          </span>
        </>
      )}
    </span>
  );
}

const CHIPS: Record<string, { label: string; tone: "good" | "warn" | "bad" | "info" | "muted" }> = {
  active: { label: "Active", tone: "good" },
  sold_out: { label: "Sold out", tone: "warn" },
  expired: { label: "Expired", tone: "muted" },
  cancelled: { label: "Cancelled", tone: "muted" },
  reserved: { label: "Reserved", tone: "info" },
  picked_up: { label: "Picked up", tone: "good" },
  no_show: { label: "No show", tone: "bad" },
  offered: { label: "Offered", tone: "info" },
  accepted: { label: "Accepted", tone: "good" },
  open: { label: "Open", tone: "info" },
  approved: { label: "Approved", tone: "good" },
  edited: { label: "Edited", tone: "info" },
  skipped: { label: "Skipped", tone: "muted" },
  manual: { label: "Manual mode", tone: "muted" },
  connected: { label: "Connected", tone: "good" },
};

/** Status chip. Uses text as well as color, so color is never the only signal. */
export function StatusChip({ status, label }: { status: string; label?: string }) {
  const chip = CHIPS[status] ?? { label: status.replace(/_/g, " "), tone: "muted" as const };
  return <span className={`chip chip-${chip.tone}`}>{label ?? chip.label}</span>;
}

export function EmptyState({
  title,
  children,
  action,
}: {
  title: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="empty">
      <Star kind="star9" color="var(--role-2)" size={72} />
      <h2>{title}</h2>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

/** Plain-language error. Pass the `message` from the API error, or any string. */
export function ErrorMessage({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="error-box" role="alert">
      <p>{message}</p>
      {onRetry && (
        <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

/** Loading placeholder. Give a size, or `lines` for a block of text lines. Hidden from screen readers. */
export function Skeleton({
  width,
  height = 16,
  radius,
  lines,
  className = "",
}: {
  width?: number | string;
  height?: number | string;
  radius?: number | string;
  lines?: number;
  className?: string;
}) {
  if (lines && lines > 1) {
    return (
      <div className={`skeleton-lines ${className}`.trim()} aria-hidden="true">
        {Array.from({ length: lines }, (_, i) => (
          <span key={i} className="skeleton" style={{ height, width: i === lines - 1 ? "60%" : "100%", borderRadius: radius }} />
        ))}
      </div>
    );
  }
  return <span className={`skeleton ${className}`.trim()} style={{ width: width ?? "100%", height, borderRadius: radius }} aria-hidden="true" />;
}

/** Progress for multi-step flows (checkout). `current` is 0-based. */
export function StepHeader({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol className="steps" aria-label="Progress">
      {steps.map((label, i) => {
        const state = i < current ? "done" : i === current ? "current" : "todo";
        return (
          <li key={label} data-state={state} aria-current={state === "current" ? "step" : undefined}>
            <span className="step-bar" />
            <span className="step-label">
              <span className="sr-only">Step {i + 1} of {steps.length}: </span>
              {label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** Animated checkmark for a finished action. */
export function SuccessCheck({ size = 72 }: { size?: number }) {
  return (
    <svg className="success-check" width={size} height={size} viewBox="0 0 72 72" fill="none" role="img" aria-label="Done">
      <circle cx="36" cy="36" r="34" />
      <path d="M21 37l10 10 20-22" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
