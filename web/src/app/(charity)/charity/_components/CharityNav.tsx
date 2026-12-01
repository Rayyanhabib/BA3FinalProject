"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./charity.module.css";

// The shared left tabs cover Requests, Accepted and History. This bar adds Schedule
// and keeps all four charity pages in one place on every screen size.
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
      <h1>{title}</h1>
      {intro && <p className="lead">{intro}</p>}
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
        Demo data. Food safety stays with the store and the charity: check and handle food properly at pickup.
        Delivery: roadmap. For now the charity collects the food, and no delivery partner has agreed to anything.
      </p>
    </div>
  );
}
