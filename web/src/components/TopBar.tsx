"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "./icons";
import { Logo } from "./Logo";
import { LIMITS_PATH, LOGIN_PATH, ROLE_LABEL, SEARCH_PATH, SIGNUP_PATH, NAV_TABS } from "@/lib/brand";
import { useBadgeCount, useSession } from "@/lib/session";
import type { Role } from "@/lib/types";

export function TopBar({ role }: { role: Role }) {
  const router = useRouter();
  const { user, loading, signOut } = useSession();
  const badge = useBadgeCount(role);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    router.push(q ? `${SEARCH_PATH[role]}?q=${encodeURIComponent(q)}` : SEARCH_PATH[role]);
  }

  async function onSignOut() {
    setOpen(false);
    await signOut();
    router.push("/");
  }

  // A signed-in user is sent home from "/", so changing role signs out first.
  async function onSwitchRole(e: React.MouseEvent) {
    setOpen(false);
    if (!user) return;
    e.preventDefault();
    await onSignOut();
  }

  const homeHref = NAV_TABS[role][0].href;
  const searchLabel = role === "shopper" ? "Search items or stores" : role === "store" ? "Search your listings" : "Search offers";
  // Cart (shopper) or notification bell (charity). Stores get neither.
  const action =
    role === "shopper"
      ? { href: "/shop/cart", label: "Cart", icon: "cart" as const }
      : role === "charity"
        ? { href: "/charity", label: "Notifications", icon: "bell" as const }
        : null;

  return (
    <header className="topbar">
      <Logo href={homeHref} responsive size={26} role={role} />
      <form className="search" role="search" onSubmit={onSearch}>
        <label htmlFor="global-search" className="sr-only">
          {searchLabel}
        </label>
        <Icon name="search" size={18} />
        <input
          id="global-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={searchLabel}
          autoComplete="off"
        />
      </form>
      <div className="topbar-actions">
        {action && (
          <Link href={action.href} className="icon-btn" aria-label={badge > 0 ? `${action.label}, ${badge}` : action.label}>
            <Icon name={action.icon} />
            {badge > 0 && <span className="badge">{badge}</span>}
          </Link>
        )}
        <div className="menu" ref={menuRef}>
          <button
            type="button"
            className="icon-btn"
            aria-haspopup="menu"
            aria-expanded={open}
            aria-label="Profile menu"
            onClick={() => setOpen((v) => !v)}
          >
            <Icon name="user" />
          </button>
          {open && (
            <div className="menu-panel" role="menu">
              <p className="menu-who">
                {loading ? "Loading..." : user ? user.display_name : `${ROLE_LABEL[role]} (not signed in)`}
                <span>{ROLE_LABEL[role]} system</span>
              </p>
              {user ? (
                <button type="button" role="menuitem" onClick={onSignOut}>
                  Sign out
                </button>
              ) : (
                <>
                  <Link href={LOGIN_PATH} role="menuitem">
                    Sign in
                  </Link>
                  <Link href={SIGNUP_PATH} role="menuitem">
                    Create account
                  </Link>
                </>
              )}
              <Link href={LIMITS_PATH} role="menuitem">
                Limits and honesty
              </Link>
              <Link href="/" role="menuitem" onClick={onSwitchRole}>
                Change role
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
