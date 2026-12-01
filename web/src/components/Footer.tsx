"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { BRAND_NAME, LIMITS_PATH } from "@/lib/brand";
import { useSession } from "@/lib/session";

/** Site footer, rendered once by the root layout. On phones it keeps clear of the fixed tab bar (see globals.css). */
export function Footer() {
  const router = useRouter();
  const { user, signOut } = useSession();

  async function onSignOut() {
    await signOut();
    router.push("/");
  }

  // A signed-in user is sent straight back home from "/", so changing role signs out first.
  async function onChangeRole(e: React.MouseEvent) {
    if (!user) return;
    e.preventDefault();
    await onSignOut();
  }

  return (
    <footer className="footer">
      <div className="footer-inner">
        <div>
          <p className="footer-brand">{BRAND_NAME}</p>
          <p className="footer-tag">Good food, before closing.</p>
        </div>
        <ul className="footer-links">
          <li>
            <Link href={LIMITS_PATH}>Limits and honesty</Link>
          </li>
          {user && (
            <>
              <li>
                <Link href="/" onClick={onChangeRole}>
                  Change role
                </Link>
              </li>
              <li>
                <button type="button" onClick={onSignOut}>
                  Sign out
                </button>
              </li>
            </>
          )}
        </ul>
        <p className="footer-copy">&copy; 2026 {BRAND_NAME}</p>
      </div>
    </footer>
  );
}
