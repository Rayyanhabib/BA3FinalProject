"use client";

import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "./api";
import type { Role, User } from "./types";

/** Loads the signed-in user. `user` is null when nobody is signed in. */
export function useSession() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    api.auth
      .me()
      .then((res) => !cancelled && setUser(res.user))
      .catch((error) => {
        if (!(error instanceof ApiError) || error.status !== 401) console.error(error);
        if (!cancelled) setUser(null);
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  const signOut = useCallback(async () => {
    await api.auth.logout().catch(() => undefined);
    setUser(null);
  }, []);

  return { user, loading, signOut };
}

/** Badge number in the top bar: cart lines for shoppers, unread notifications for charities. */
export function useBadgeCount(role: Role): number {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let cancelled = false;
    const done = (n: number) => !cancelled && setCount(n);
    if (role === "shopper") api.shop.cart().then((c) => done(c.lines.length)).catch(() => done(0));
    else if (role === "charity") api.notifications.list({ unread: true }).then((n) => done(n.unread_count)).catch(() => done(0));
    return () => {
      cancelled = true;
    };
  }, [role]);
  return count;
}
