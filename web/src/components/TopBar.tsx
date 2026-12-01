"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "./icons";
import { Logo } from "./Logo";
import { useCartDrawer } from "./CartDrawer";
import { useNotificationDrawer } from "./NotificationDrawer";
import { LOGIN_PATH, ROLE_LABEL, SIGNUP_PATH, NAV_TABS } from "@/lib/brand";
import { useBadgeCount, useSession } from "@/lib/session";
import type { Role } from "@/lib/types";

export function TopBar({ role }: { role: Role }) {
  const router = useRouter();
  const { user, loading, signOut } = useSession();
  const badge = useBadgeCount(role);
  const cart = useCartDrawer();
  const notifications = useNotificationDrawer();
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
  // Shoppers get a cart icon (opens the cart drawer); every role gets the bell (opens the notifications drawer).
  const bellBadge = role === "charity" ? badge : 0;

  return (
    <header className="topbar">
      <Logo href={homeHref} responsive size={20} role={role} />
      <div className="topbar-actions">
        {role === "shopper" && (
          <Link
            href="/shop/cart"
            className="icon-btn"
            aria-label={badge > 0 ? `Cart, ${badge}` : "Cart"}
            onClick={(e) => {
              e.preventDefault();
              cart.show();
            }}
          >
            <Icon name="cart" />
            {badge > 0 && <span className="badge">{badge}</span>}
          </Link>
        )}
        <button type="button" className="icon-btn" aria-label={bellBadge > 0 ? `Notifications, ${bellBadge}` : "Notifications"} onClick={notifications.show}>
          <Icon name="bell" />
          {bellBadge > 0 && <span className="badge">{bellBadge}</span>}
        </button>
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
