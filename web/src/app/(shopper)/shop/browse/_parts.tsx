"use client";

// Pieces shared by the browsing pages (home, browse, stores, favorites, listing). Demo data only.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Button, Price } from "@/components/ui";
import { errorMessage } from "@/lib/api";
import { formatWindow } from "@/lib/format";
import type { ShopListing, ShopStore } from "@/lib/types";
import { setFavorite } from "./_data";

const CSS = `
.sb-subnav { display: flex; gap: .25rem; margin: 0 0 1rem; overflow-x: auto; }
.sb-subnav a { padding: .4rem .9rem; border-radius: 999px; text-decoration: none; color: var(--muted); font-weight: 600; white-space: nowrap; min-height: 44px; display: inline-flex; align-items: center; }
.sb-subnav a[aria-current="page"] { background: var(--green-100); color: var(--green-900); }
.sb-grid { list-style: none; margin: 0; padding: 0; display: grid; gap: .75rem; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); }
.sb-card { position: relative; background: #fff; border: 1px solid var(--line); border-radius: var(--radius); overflow: hidden; height: 100%; display: flex; flex-direction: column; }
.sb-card:focus-within { outline: 2px solid var(--blue-700); }
.sb-art { aspect-ratio: 16 / 9; width: 100%; display: block; }
.sb-body { padding: .75rem; display: flex; flex-direction: column; gap: .25rem; flex: 1; }
.sb-body h3 { margin: 0; font-size: 1rem; }
.sb-body h3 a { color: var(--ink); text-decoration: none; }
.sb-body h3 a::after { content: ""; position: absolute; inset: 0; }
.sb-store { color: var(--muted); font-size: .9rem; margin: 0; }
.sb-meta { font-size: .85rem; color: var(--muted); margin: 0; }
.sb-low { color: var(--amber-900); font-weight: 600; }
.sb-row { display: flex; gap: .5rem; flex-wrap: wrap; align-items: center; }
.sb-chips { display: flex; gap: .5rem; flex-wrap: wrap; margin: .75rem 0; }
.sb-chip { min-height: 44px; display: inline-flex; align-items: center; padding: 0 .9rem; border-radius: 999px; border: 1px solid var(--line); background: #fff; color: var(--ink); font: inherit; font-weight: 600; text-decoration: none; cursor: pointer; }
.sb-chip[aria-pressed="true"], .sb-chip[aria-current="true"] { background: var(--green-700); border-color: var(--green-700); color: #fff; }
.sb-hscroll { list-style: none; margin: 0; padding: 0 0 .5rem; display: flex; gap: .75rem; overflow-x: auto; }
.sb-hscroll > li { flex: 0 0 min(240px, 75%); }
.sb-store-card { position: relative; background: #fff; border: 1px solid var(--line); border-radius: var(--radius); padding: .75rem; height: 100%; display: flex; flex-direction: column; gap: .25rem; }
.sb-store-card:focus-within { outline: 2px solid var(--blue-700); }
.sb-store-card h3 { margin: 0; font-size: 1rem; }
.sb-store-card h3 a { color: var(--ink); text-decoration: none; }
.sb-store-card h3 a::after { content: ""; position: absolute; inset: 0; }
.sb-skel { background: linear-gradient(90deg, #eceee9, #f6f7f4, #eceee9); border-radius: var(--radius); min-height: 220px; }
.sb-section { margin: 1.5rem 0; }
.sb-section-head { display: flex; justify-content: space-between; align-items: baseline; gap: .5rem; }
.sb-filters { display: grid; gap: .75rem; grid-template-columns: 1fr; margin-bottom: .5rem; }
@media (min-width: 640px) { .sb-filters { grid-template-columns: 2fr 1fr; } }
.sb-detail { display: grid; gap: 1rem; }
@media (min-width: 768px) { .sb-detail { grid-template-columns: 1fr 1fr; } }
.sb-detail .sb-art { border-radius: var(--radius); }
.sb-qty { display: flex; align-items: center; gap: .5rem; }
.sb-qty input { width: 5rem; text-align: center; }
.sb-stat { color: var(--green-900); font-weight: 700; }
.sb-review { border-top: 1px solid var(--line); padding: .75rem 0; }
.sb-review:first-child { border-top: 0; }
.sb-fav-btn[aria-pressed="true"] { background: var(--green-100); }
`;

export function BrowseStyles() {
  return <style>{CSS}</style>;
}

/** Local links between the browsing pages. The left tabs hold Browse, Favorites, Cart and Orders. */
export function SubNav() {
  const pathname = usePathname();
  const links = [
    { href: "/shop", label: "Home" },
    { href: "/shop/browse", label: "Browse" },
    { href: "/shop/stores", label: "Stores" },
    { href: "/shop/favorites", label: "Favorites" },
  ];
  return (
    <nav aria-label="Shopping sections" className="sb-subnav">
      <BrowseStyles />
      {links.map((l) => (
        <Link key={l.href} href={l.href} aria-current={pathname === l.href ? "page" : undefined}>
          {l.label}
        </Link>
      ))}
    </nav>
  );
}

/** Loads data once and again when `reload` is called or `deps` change. */
export function useAsync<T>(load: () => Promise<T>, deps: unknown[]) {
  const [state, setState] = useState<{ data: T | null; error: string | null; loading: boolean }>({
    data: null,
    error: null,
    loading: true,
  });
  const run = useCallback(load, deps);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let cancelled = false;
    setState((s) => ({ ...s, loading: true, error: null }));
    run()
      .then((data) => !cancelled && setState({ data, error: null, loading: false }))
      .catch((e) => !cancelled && setState({ data: null, error: errorMessage(e), loading: false }));
    return () => {
      cancelled = true;
    };
  }, [run, tick]);
  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { ...state, reload };
}

/** Grey placeholder cards while data loads. */
export function SkeletonGrid({ count = 6 }: { count?: number }) {
  return (
    <ul className="sb-grid" aria-busy="true" aria-label="Loading">
      {Array.from({ length: count }, (_, i) => (
        <li key={i} className="sb-skel" aria-hidden="true" />
      ))}
    </ul>
  );
}

// Our own simple illustrations, one per image key. Drawn for this project from basic shapes.
const ART: Record<string, { bg: string; fg: string; shape: React.ReactNode }> = {
  bread: {
    bg: "#fff1d0",
    fg: "#c98a2b",
    shape: <path d="M30 70c-10 0-14-14-6-22 4-12 18-18 36-18s32 6 36 18c8 8 4 22-6 22v8H30v-8Z" />,
  },
  rice: {
    bg: "#e3f1ea",
    fg: "#1f6b4f",
    shape: (
      <>
        <path d="M24 52h72c0 20-14 32-36 32S24 72 24 52Z" />
        <path d="M34 50c4-14 14-20 26-20s22 6 26 20Z" fill="#fff" stroke="#1f6b4f" strokeWidth="3" />
      </>
    ),
  },
  noodle: {
    bg: "#e5eefa",
    fg: "#1b4f8a",
    shape: (
      <>
        <path d="M22 50h76c0 22-16 34-38 34S22 72 22 50Z" />
        <path d="M40 46c0-8 6-8 6-16m14 16c0-8 6-8 6-16m14 16c0-8 6-8 6-16" fill="none" stroke="#1b4f8a" strokeWidth="3" strokeLinecap="round" />
      </>
    ),
  },
  sticky: {
    bg: "#fff1d0",
    fg: "#8a6a1f",
    shape: <path d="M30 80V46l30-18 30 18v34Zm14-34v34m16-44v44m16-34v34" fill="#d9a93a" stroke="#8a6a1f" strokeWidth="3" />,
  },
  dessert: {
    bg: "#fde8e6",
    fg: "#a32620",
    shape: (
      <>
        <path d="M34 44h52l-6 36H40Z" />
        <circle cx="48" cy="38" r="9" fill="#f2b84b" />
        <circle cx="64" cy="34" r="9" fill="#1f6b4f" />
        <circle cx="76" cy="40" r="8" fill="#f2b84b" />
      </>
    ),
  },
  salad: {
    bg: "#e3f1ea",
    fg: "#2f8a5f",
    shape: (
      <>
        <path d="M24 52h72c0 20-14 32-36 32S24 72 24 52Z" />
        <circle cx="46" cy="46" r="10" fill="#7bc496" />
        <circle cx="64" cy="42" r="11" fill="#1f6b4f" />
        <circle cx="80" cy="47" r="8" fill="#f2b84b" />
      </>
    ),
  },
};

export function Illustration({ name, label }: { name: string; label?: string }) {
  const art = ART[name] ?? ART.bread;
  return (
    <svg
      className="sb-art"
      viewBox="0 0 120 90"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      <rect width="120" height="90" fill={art.bg} />
      <g fill={art.fg}>{art.shape}</g>
    </svg>
  );
}

export function ListingCard({ listing }: { listing: ShopListing }) {
  const low = listing.quantity <= 3;
  return (
    <article className="sb-card">
      <Illustration name={listing.image} />
      <div className="sb-body">
        <h3>
          <Link href={`/shop/listing/${listing.id}`}>{listing.item_name}</Link>
        </h3>
        <p className="sb-store">
          {listing.store.name}, {listing.store.district}
        </p>
        <Price price={listing.price_vnd} regular={listing.regular_price_vnd} />
        <p className="sb-meta">Pickup {formatWindow(listing.pickup_start, listing.pickup_end)}</p>
        <p className={`sb-meta ${low ? "sb-low" : ""}`}>
          {listing.quantity} left{low ? ", going fast" : ""}
        </p>
      </div>
    </article>
  );
}

export function ListingGrid({ listings }: { listings: ShopListing[] }) {
  return (
    <ul className="sb-grid">
      {listings.map((l) => (
        <li key={l.id}>
          <ListingCard listing={l} />
        </li>
      ))}
    </ul>
  );
}

export function Rating({ avg, count }: { avg: number; count: number }) {
  if (count === 0) return <span className="muted">No reviews yet</span>;
  return (
    <span>
      <span aria-hidden="true">★ </span>
      <strong>{avg.toFixed(1)}</strong> <span className="muted">({count} reviews)</span>
      <span className="sr-only"> rated {avg.toFixed(1)} out of 5</span>
    </span>
  );
}

export function StoreCard({ store }: { store: ShopStore }) {
  return (
    <article className="sb-store-card">
      <h3>
        <Link href={`/shop/stores/${store.id}`}>{store.name}</Link>
      </h3>
      <p className="sb-meta">
        {store.district}, closes {store.closing_time}
      </p>
      <Rating avg={store.rating_avg} count={store.rating_count} />
      <p className="sb-meta">
        {store.active_listings === 0 ? "Nothing listed right now" : `${store.active_listings} listed now`}
        {store.is_favorite ? ", in your favorites" : ""}
      </p>
    </article>
  );
}

export function StoreGrid({ stores }: { stores: ShopStore[] }) {
  return (
    <ul className="sb-grid">
      {stores.map((s) => (
        <li key={s.id}>
          <StoreCard store={s} />
        </li>
      ))}
    </ul>
  );
}

/** Like / unlike a store. Calls `onChange` with the new state after the server (or sample) accepts it. */
export function FavoriteButton({
  storeId,
  isFavorite,
  onChange,
}: {
  storeId: number;
  isFavorite: boolean;
  onChange?: (next: boolean) => void;
}) {
  const [on, setOn] = useState(isFavorite);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => setOn(isFavorite), [isFavorite]);

  async function toggle() {
    setBusy(true);
    setError(null);
    try {
      await setFavorite(storeId, !on);
      setOn(!on);
      onChange?.(!on);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <span>
      <Button variant="secondary" className="sb-fav-btn" aria-pressed={on} disabled={busy} onClick={toggle}>
        <span aria-hidden="true">{on ? "♥" : "♡"}</span> {on ? "Liked" : "Like this store"}
      </Button>
      {error && (
        <span role="alert" className="field-error">
          {error}
        </span>
      )}
    </span>
  );
}
