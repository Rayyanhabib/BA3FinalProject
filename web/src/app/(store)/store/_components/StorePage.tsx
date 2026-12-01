"use client";

import { PageHeader } from "@/components/ui";
import styles from "./store.module.css";

/**
 * Shared frame for the store pages: one big heading, an optional subtitle and header actions.
 * The tab bar already lists the store sections, so there is no second navigation here.
 */
export function StorePage({
  title,
  subtitle,
  actions,
  backHref,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  backHref?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={styles.page}>
      <PageHeader title={title} subtitle={subtitle} backHref={backHref} actions={actions} />
      {children}
    </div>
  );
}
