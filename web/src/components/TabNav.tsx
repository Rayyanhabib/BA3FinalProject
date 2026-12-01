"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "./icons";
import { tabsFor, type NavTab } from "@/lib/brand";
import { useSession } from "@/lib/session";
import type { Role } from "@/lib/types";

// The first (home) tab matches only its exact path. Others match their own route, nested routes and any `match` prefix.
function isActive(pathname: string, tab: NavTab, tabs: NavTab[]): boolean {
  if (pathname === tab.href) return true;
  if (tab === tabs[0]) return false;
  const prefixes = [tab.href, ...(tab.match ?? [])];
  return prefixes.some((p) => pathname === p || pathname.startsWith(p + "/"));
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
              <Link
                href={tab.href}
                className="tab"
                aria-current={isActive(pathname, tab, tabs) ? "page" : undefined}
              >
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
              <Link
                href={tab.href}
                className="tab"
                aria-current={isActive(pathname, tab, tabs) ? "page" : undefined}
              >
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
