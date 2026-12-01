import Link from "next/link";
import { BRAND_NAME } from "@/lib/brand";

/** Logo placeholder: a plate with a leaf, drawn for this project. Replace once the name is chosen. */
export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="logo" aria-label={`${BRAND_NAME} home`}>
      <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
        <circle cx="16" cy="16" r="15" fill="var(--green-700)" />
        <circle cx="16" cy="16" r="10" fill="none" stroke="var(--cream)" strokeWidth="1.6" />
        <path d="M11 19c0-5 4-8 10-8 0 6-3 10-8 10-1 0-2-.5-2-2Z" fill="var(--amber-400)" />
      </svg>
      <span className="logo-text">{BRAND_NAME}</span>
    </Link>
  );
}
