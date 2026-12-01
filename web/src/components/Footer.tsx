"use client";

import { usePathname, useRouter } from "next/navigation";
import { Logo } from "./Logo";
import { LOGIN_PATH, SIGNUP_PATH, SLOGAN } from "@/lib/brand";
import { useSession } from "@/lib/session";

/** Site footer, rendered once by the root layout. On phones it keeps clear of the fixed tab bar (see globals.css). */
export function Footer() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, signOut } = useSession();

  async function onSignOut() {
    await signOut();
    router.push("/");
  }

  // The sign-in pages (role chooser, login, sign up) have no footer.
  if (pathname === "/" || pathname === LOGIN_PATH || pathname === SIGNUP_PATH) return null;

  return (
    <footer className="footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <Logo size={20} />
          <p className="footer-tag">{SLOGAN}</p>
        </div>
        <ul className="footer-links">
          {user && (
            <>
              <li>
                <button type="button" onClick={onSignOut}>
                  Sign out
                </button>
              </li>
            </>
          )}
        </ul>
      </div>
    </footer>
  );
}
