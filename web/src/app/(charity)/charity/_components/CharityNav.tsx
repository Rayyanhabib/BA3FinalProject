"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PageHeader } from "@/components/ui";
import styles from "./charity.module.css";

// The shared tab bar covers Requests, Accepted and History. This pill bar adds Schedule
// and keeps all four charity pages one tap apart on every screen size.
const LINKS = [
  { href: "/charity", label: "Requests" },
  { href: "/charity/accepted", label: "Accepted" },
  { href: "/charity/schedule", label: "Schedule" },
  { href: "/charity/history", label: "History" },
];

export function CharityPage({ title, intro, children }: { title: string; intro?: string; children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <div className={styles.page}>
      <PageHeader title={title} subtitle={intro} />
      <nav aria-label="Charity pages">
        <ul className={styles.subnav}>
          {LINKS.map((l) => (
            <li key={l.href}>
              <Link href={l.href} aria-current={pathname === l.href ? "page" : undefined}>
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {children}
      <p className={styles.note}>
        Food safety stays with the store and the charity: check and handle food properly at pickup. Delivery: roadmap. For now the
        charity collects the food, and no delivery partner has agreed to anything.
      </p>
    </div>
  );
}
