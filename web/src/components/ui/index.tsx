import Link from "next/link";
import { discountPct, formatVnd } from "@/lib/format";

type ButtonProps = {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  children: React.ReactNode;
  href?: string;
} & React.ButtonHTMLAttributes<HTMLButtonElement>;

/** Button. Pass `href` to render a link that looks the same. */
export function Button({ variant = "primary", href, children, className = "", type = "button", ...rest }: ButtonProps) {
  const cls = `btn btn-${variant} ${className}`.trim();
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

export function Card({
  title,
  children,
  footer,
  as: Tag = "section",
}: {
  title?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  as?: "section" | "article" | "div";
}) {
  return (
    <Tag className="card">
      {title && <h2 className="card-title">{title}</h2>}
      <div className="card-body">{children}</div>
      {footer && <div className="card-footer">{footer}</div>}
    </Tag>
  );
}

/** Price in VND. With a regular price it shows the old price struck out and a discount badge. */
export function Price({ price, regular }: { price: number; regular?: number }) {
  const hasDiscount = regular !== undefined && regular > price;
  const pct = hasDiscount ? discountPct(regular, price) : 0;
  return (
    <span className="price">
      <span className="price-now">{formatVnd(price)}</span>
      {hasDiscount && (
        <>
          <del className="price-was">
            <span className="sr-only">Regular price </span>
            {formatVnd(regular)}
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
      <svg width="48" height="48" viewBox="0 0 48 48" fill="none" aria-hidden="true" focusable="false">
        <circle cx="24" cy="24" r="21" stroke="var(--green-700)" strokeWidth="2" />
        <circle cx="24" cy="24" r="12" stroke="var(--green-700)" strokeWidth="2" strokeDasharray="3 4" />
      </svg>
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
        <button type="button" className="btn btn-secondary" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}
