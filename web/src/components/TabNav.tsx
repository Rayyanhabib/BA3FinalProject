"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCartDrawer } from "./CartDrawer";
import { Icon } from "./icons";
import { tabsFor, type NavTab } from "@/lib/brand";
import { useSession } from "@/lib/session";
import type { Role } from "@/lib/types";

// Exact match for the first (home) tab; the others also match their nested routes.
function isActive(pathname: string, tab: NavTab, tabs: NavTab[]): boolean {
  if (pathname === tab.href) return true;
  if (tab === tabs[0]) return false;
  return pathname.startsWith(tab.href + "/");
}

// On the shopper side the Cart tab opens the cart drawer (the link is the fallback).
function opensCart(role: Role, tab: NavTab): boolean {
  return role === "shopper" && tab.href === "/shop/cart";
}

/**
 * Shows the tabs for a role (a store sees the tabs for its own mode). Renders a left rail on wide screens and a
 * bottom bar on phone widths (the switch is in CSS, so there is one set of links per layout).
 */
export function TabNav({ role, label }: { role: Role; label: string }) {
  const pathname = usePathname();
  const cart = useCartDrawer();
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
                onClick={opensCart(role, tab) ? (e) => { e.preventDefault(); cart.show(); } : undefined}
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
                onClick={opensCart(role, tab) ? (e) => { e.preventDefault(); cart.show(); } : undefined}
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
