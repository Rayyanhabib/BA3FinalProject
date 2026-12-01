"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { homeFor, LOGIN_PATH, SIGNUP_PATH } from "@/lib/brand";
import { useSession } from "@/lib/session";

const ENTRY_PATHS = ["/", LOGIN_PATH, SIGNUP_PATH];

/** Rendered once by the root layout. A signed-in user on the landing, sign-in or sign-up page goes to their own home. */
export function SignedInRedirect() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, loading } = useSession();

  useEffect(() => {
    if (!loading && user && ENTRY_PATHS.includes(pathname)) router.replace(homeFor(user.role));
  }, [loading, user, pathname, router]);

  return null;
}
