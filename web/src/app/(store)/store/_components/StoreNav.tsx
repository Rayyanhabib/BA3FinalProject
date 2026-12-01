"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./store.module.css";

// Manual-mode sections. The shared left tabs also list connected-mode pages, so this
// bar gives manual-mode stores the full set of their own pages in one place.
const LINKS = [
  { href: "/store", label: "Home" },
  { href: "/store/new", label: "New listing" },
  { href: "/store/listings", label: "My listings" },
  { href: "/store/donations", label: "Donations" },
  { href: "/store/orders", label: "Orders" },
  { href: "/store/settings", label: "Settings" },
];

export function StoreNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Store pages">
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
  );
}

export function StorePage({ title, intro, children }: { title: string; intro?: string; children: React.ReactNode }) {
  return (
    <div className={styles.page}>
      <h1>{title}</h1>
      {intro && <p className="lead">{intro}</p>}
      <StoreNav />
      {children}
    </div>
  );
}
