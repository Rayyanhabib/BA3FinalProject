"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { homeFor } from "@/lib/brand";
import { useSession } from "@/lib/session";
import type { Role } from "@/lib/types";

/**
 * Wraps a system's pages (used by each role's layout). A signed-in user whose role differs
 * from `role` is sent to the home page of their own system. Nobody signed in is left alone.
 */
export function RoleGuard({ role, children }: { role: Role; children: React.ReactNode }) {
  const router = useRouter();
  const { user, loading } = useSession();
  const wrongRole = !loading && user !== null && user.role !== role;

  useEffect(() => {
    if (wrongRole && user) router.replace(homeFor(user.role));
  }, [wrongRole, user, router]);

  if (wrongRole) {
    return (
      <p className="muted" role="status">
        This page is for another system. Taking you to your own...
      </p>
    );
  }
  return <>{children}</>;
}
