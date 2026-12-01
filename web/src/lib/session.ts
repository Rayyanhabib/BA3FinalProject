"use client";

import { useCallback, useEffect, useState } from "react";
import { api, ApiError, onAuthChange, onCartChange } from "./api";
import type { Role, User } from "./types";

// One shared session for the whole page: the top bar, tabs and redirects all read the same
// user, and sign-in, sign-up and sign-out (see api.auth) update it at once.
interface SessionState {
  user: User | null;
  loading: boolean;
}
let state: SessionState = { user: null, loading: true };
let started = false;
const subscribers = new Set<() => void>();

function setState(next: SessionState) {
  state = next;
  subscribers.forEach((fn) => fn());
}

function load() {
  if (started) return;
  started = true;
  api.auth
    .me()
    .then((res) => setState({ user: res.user, loading: false }))
    .catch((error) => {
      if (!(error instanceof ApiError) || error.status !== 401) console.error(error);
      setState({ user: null, loading: false });
    });
}

onAuthChange((user) => {
  started = true;
  setState({ user, loading: false });
});

/** The signed-in user. `user` is null when nobody is signed in. */
export function useSession() {
  const [snapshot, setSnapshot] = useState<SessionState>(state);

  useEffect(() => {
    const update = () => setSnapshot(state);
    subscribers.add(update);
    load();
    update();
    return () => {
      subscribers.delete(update);
    };
  }, []);

  const signOut = useCallback(async () => {
    await api.auth.logout().catch(() => undefined);
  }, []);

  return { user: snapshot.user, loading: snapshot.loading, signOut };
}

/** Badge number in the top bar: cart lines for shoppers, unread notifications for charities. */
export function useBadgeCount(role: Role): number {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let cancelled = false;
    const done = (n: number) => !cancelled && setCount(n);
    const refresh = () => {
      if (role === "shopper") api.shop.cart().then((c) => done(c.lines.length)).catch(() => done(0));
      else if (role === "charity") api.notifications.list({ unread: true }).then((n) => done(n.unread_count)).catch(() => done(0));
    };
    refresh();
    // The cart changes from other components (add to cart, remove, checkout).
    const off = role === "shopper" ? onCartChange(refresh) : undefined;
    return () => {
      cancelled = true;
      off?.();
    };
  }, [role]);
  return count;
}
