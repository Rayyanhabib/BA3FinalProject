"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "../icons";

/** Large page title with an optional back button. `backHref` goes to a fixed page; `back` goes to the previous page. */
export function PageHeader({
  title,
  subtitle,
  backHref,
  back,
  actions,
}: {
  title: string;
  subtitle?: string;
  backHref?: string;
  back?: boolean;
  actions?: React.ReactNode;
}) {
  const router = useRouter();
  return (
    <header className="page-header">
      {backHref ? (
        <Link href={backHref} className="back-btn" aria-label="Go back">
          <Icon name="back" />
        </Link>
      ) : back ? (
        <button type="button" className="back-btn" aria-label="Go back" onClick={() => router.back()}>
          <Icon name="back" />
        </button>
      ) : null}
      <div className="page-header-text">
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {actions}
    </header>
  );
}
