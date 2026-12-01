"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "./icons";
import { tabsFor, type NavTab } from "@/lib/brand";
import { useSession } from "@/lib/session";
import type { Role } from "@/lib/types";

function isActive(pathname: string, tab: NavTab, tabs: NavTab[]): boolean {
  if (pathname === tab.href) return true;
  // A deeper path belongs to the tab with the longest matching prefix.
  const match = tabs
    .filter((t) => pathname.startsWith(t.href + "/"))
    .sort((a, b) => b.href.length - a.href.length)[0];
  return match?.href === tab.href;
}

/**
 * Shows the tabs for a role (a store sees the tabs for its own mode). Renders a left rail on wide screens and a
 * bottom bar on phone widths (the switch is in CSS, so there is one set of links per layout).
 */
export function TabNav({ role, label }: { role: Role; label: string }) {
  const pathname = usePathname();
  const { user } = useSession();
  const tabs = tabsFor(role, user?.role === "store" ? user.store_mode : null);
  return (
    <>
      <nav className="tabs-side" aria-label={`${label} sections`}>
        <ul>
          {tabs.map((tab) => (
            <li key={tab.href}>
              <Link href={tab.href} className="tab" aria-current={isActive(pathname, tab, tabs) ? "page" : undefined}>
                <Icon name={tab.icon} />
                <span>{tab.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <nav className="tabs-bottom" aria-label={`${label} sections, bottom bar`}>
        <ul>
          {tabs.map((tab) => (
            <li key={tab.href}>
              <Link href={tab.href} className="tab" aria-current={isActive(pathname, tab, tabs) ? "page" : undefined}>
                <Icon name={tab.icon} size={22} />
                <span>{tab.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
