"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button, EmptyState, PageHeader, Skeleton, StatusChip } from "@/components/ui";
import { useSession } from "@/lib/session";
import styles from "./connected.module.css";

const TABS = [
  { href: "/store/forecast", label: "Forecast" },
  { href: "/store/suggestions", label: "Suggestions" },
  { href: "/store/insights", label: "Insights" },
  { href: "/store/upload", label: "Upload" },
];

/**
 * Wraps the connected-store pages. The extra tabs (Forecast, Suggestions, Insights, Upload) show only
 * for connected stores; manual-mode stores see how to upgrade.
 */
export function ConnectedOnly({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: (storeId: number) => React.ReactNode;
}) {
  const { user, loading } = useSession();
  const pathname = usePathname();

  if (loading) {
    return (
      <div className={styles.stack} role="status" aria-label="Loading">
        <Skeleton height={44} radius={22} />
        <Skeleton height={36} width="60%" />
        <Skeleton height={140} radius={24} />
      </div>
    );
  }
  if (!user || user.role !== "store" || user.store_id === null) {
    return (
      <EmptyState title="Sign in as a store" action={<Button href="/login">Sign in</Button>}>
        These pages are for store accounts.
      </EmptyState>
    );
  }
  if (user.store_mode !== "connected") {
    return (
      <EmptyState title="Upgrade to connected mode" action={<Button href="/store">Back to Today</Button>}>
        Forecasts, suggested listings, insights and upload are available to connected stores. Your store is in manual mode.
      </EmptyState>
    );
  }
  return (
    <div className={styles.page}>
      <nav aria-label="Connected store sections" className={styles.navWrap}>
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
      <PageHeader title={title} subtitle={subtitle} actions={<StatusChip status="connected" />} />
      {children(user.store_id)}
    </div>
  );
}

export { styles };
