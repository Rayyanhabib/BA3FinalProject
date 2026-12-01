"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Card, EmptyState, StatusChip } from "@/components/ui";
import { useSession } from "@/lib/session";
import styles from "./connected.module.css";

const TABS = [
  { href: "/store/forecast", label: "Forecast" },
  { href: "/store/suggestions", label: "Suggested listings" },
  { href: "/store/insights", label: "Insights" },
  { href: "/store/upload", label: "Upload" },
];

/** Small label placed next to every number: all figures here are demo data. */
export function Demo() {
  return <span className={styles.demo}>Demo data</span>;
}

/**
 * Wraps the connected-store pages. The extra tabs (Forecast, Suggested listings,
 * Insights, Upload) show only for connected stores; manual-mode stores see how to upgrade.
 */
export function ConnectedOnly({ title, children }: { title: string; children: (storeId: number) => React.ReactNode }) {
  const { user, loading } = useSession();
  const pathname = usePathname();

  if (loading) return <p className="muted" role="status">Loading...</p>;
  if (!user || user.role !== "store" || user.store_id === null) {
    return (
      <EmptyState title="Sign in as a store" action={<Link className="btn btn-primary" href="/login">Sign in</Link>}>
        These pages are for store accounts.
      </EmptyState>
    );
  }
  if (user.store_mode !== "connected") {
    return (
      <EmptyState title="Upgrade to connected mode" action={<Link className="btn btn-primary" href="/store">Back to Today</Link>}>
        Forecasts, suggested listings, insights and upload are available to connected stores. Your store is in manual mode.
      </EmptyState>
    );
  }
  return (
    <div>
      <nav aria-label="Connected store sections">
        <ul className={styles.subnav}>
          {TABS.map((t) => (
            <li key={t.href}>
              <Link href={t.href} aria-current={pathname === t.href || pathname.startsWith(t.href + "/") ? "page" : undefined}>
                {t.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className={styles.head}>
        <h1>{title}</h1>
        <StatusChip status="connected" />
      </div>
      {children(user.store_id)}
    </div>
  );
}

export { Card, styles };
