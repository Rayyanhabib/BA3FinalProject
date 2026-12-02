"use client";

import { useCallback } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

/** An id kept in the URL query (for example `?offer=3`), so back, forward and reload keep the open panel. */
export function useQueryId(key: string): [number | null, (id: number | null) => void] {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const raw = params.get(key);
  const id = raw && /^\d+$/.test(raw) ? Number(raw) : null;
  const set = useCallback(
    (next: number | null) => {
      const q = new URLSearchParams(params.toString());
      if (next === null) q.delete(key);
      else q.set(key, String(next));
      const qs = q.toString();
      router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [params, router, pathname, key],
  );
  return [id, set];
}
