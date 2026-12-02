"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";

/**
 * One URL query value (for example `?listing=12`) that drives an open panel.
 * `open(value)` adds a history entry so Back closes the panel; `close()` removes the value in place.
 */
export function useQueryParam(name: string) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const value = params.get(name);

  const go = useCallback(
    (next: string | null, replace: boolean) => {
      const q = new URLSearchParams(params.toString());
      if (next === null) q.delete(name);
      else q.set(name, next);
      const qs = q.toString();
      const url = qs ? `${pathname}?${qs}` : pathname;
      if (replace) router.replace(url, { scroll: false });
      else router.push(url, { scroll: false });
    },
    [params, name, pathname, router],
  );

  const open = useCallback((v: string | number) => go(String(v), false), [go]);
  const close = useCallback(() => go(null, true), [go]);
  return { value, open, close };
}
