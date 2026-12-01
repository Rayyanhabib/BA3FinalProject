"use client";

// Pieces shared by the shopper browsing pages (home, browse, stores, favorites, listing).
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Button, ListingCard, Skeleton, useToast } from "@/components/ui";
import { REGIONS, useLocation } from "@/lib/location";
import { errorMessage } from "@/lib/api";
import { discountPct, formatMoney, formatTime } from "@/lib/format";
import { altFor, imageFor, type FoodImage, type ImageTag } from "@/lib/images";
import type { ShopListing, ShopStore } from "@/lib/types";
import { addListingToCart, photoFor } from "../cart/_shared";
import { setFavorite } from "./_data";
import styles from "./_shop.module.css";

export { styles };

/** Loads data once, and again when `reload` is called or `deps` change. */
export function useAsync<T>(load: () => Promise<T>, deps: unknown[]) {
  const [state, setState] = useState<{ data: T | null; error: string | null; loading: boolean }>({
    data: null,
    error: null,
    loading: true,
  });
  // eslint-disable-next-line react-hooks/exhaustive-deps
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

/* ---------- Photos and times ---------- */

/** A photo that fits the dish: by name first, then by category. */
export function photoForListing(l: ShopListing) {
  return photoFor(l.item_name, l.id, l.category);
}

const STORE_TAG: Record<string, ImageTag> = {
  bakery: "storefront",
  rice: "boxed-meal",
  dessert: "pastry",
  salad: "shelf",
  noodle: "hot-counter",
};
export function photoForStore(s: ShopStore): FoodImage {
  return imageFor(STORE_TAG[s.category] ?? "fresh", s.id);
}

/** "19:00" to "7:00 PM" */
export function clockFromHm(hm: string): string {
  const [h, m] = hm.split(":").map(Number);
  const d = new Date(2000, 0, 1, h, m || 0);
  return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

/* ---------- Where to look ---------- */

/** First step for a shopper: pick a place. Shown until a region is set. */
export function LocationCard() {
  const loc = useLocation();
  const [text, setText] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!loc.setFromQuery(text)) setNote("We could not find that. Try a town or ZIP code.");
  }
  async function here() {
    setBusy(true);
    setNote(null);
    if (!(await loc.useMyLocation())) setNote("We could not tell where you are. Try a town or ZIP code.");
    setBusy(false);
  }

  return (
    <section className={styles.where} aria-labelledby="where-h">
      <h2 id="where-h">Where should we look?</h2>
      <form className={styles.whereForm} onSubmit={submit}>
        <label htmlFor="where-q" className="sr-only">
          Address, town or ZIP code
        </label>
        <input id="where-q" className={styles.whereInput} value={text} onChange={(e) => setText(e.target.value)} placeholder="Address, town or ZIP" autoComplete="postal-code" />
        <Button type="submit">Find food</Button>
      </form>
      {note && (
        <p role="alert" className="field-error" style={{ margin: 0 }}>
          {note}
        </p>
      )}
      <Button variant="secondary" size="sm" onClick={here} disabled={busy}>
        {busy ? "Looking..." : "Use my location"}
      </Button>
      <div className={styles.optionRow}>
        {REGIONS.map((r) => (
          <button key={r.id} type="button" className={styles.pill} onClick={() => loc.setRegion(r.id)}>
            {r.label}
          </button>
        ))}
      </div>
    </section>
  );
}

/** Small chip with the chosen place and a way to change it. */
export function PlaceChip() {
  const { region, clear } = useLocation();
  if (!region) return null;
  return (
    <p className={styles.place}>
      <span className={styles.placeName}>{region.label}</span>
      <button type="button" className={styles.placeChange} onClick={clear}>
        Change
      </button>
    </p>
  );
}

/* ---------- Loading ---------- */

export function SkeletonTiles({ count = 6 }: { count?: number }) {
  return (
    <div className="listing-grid" aria-busy="true" aria-label="Loading">
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} height={280} radius={22} />
      ))}
    </div>
  );
}

/* ---------- Listings ---------- */

/** Every food listing is one shared card. The + button adds one to the cart; the name opens the details. */
export function ListingGrid({ listings }: { listings: ShopListing[] }) {
  const toast = useToast();
  const [inCart, setInCart] = useState<Record<number, number>>({});

  async function add(l: ShopListing) {
    try {
      const next = (inCart[l.id] ?? l.in_cart ?? 0) + 1;
      if (next > l.quantity) {
        toast.show("That is all they have left", { tone: "error" });
        return;
      }
      await addListingToCart(l, next);
      setInCart((m) => ({ ...m, [l.id]: next }));
      toast.show(`${l.item_name} added to cart`, { tone: "success" });
    } catch (e) {
      toast.show(errorMessage(e), { tone: "error" });
    }
  }

  return (
    <div className="listing-grid">
      {listings.map((l) => {
        const photo = photoForListing(l);
        const soldOut = l.quantity <= 0;
        const pct = l.regular_price_vnd > l.price_vnd ? discountPct(l.regular_price_vnd, l.price_vnd) : 0;
        return (
          <ListingCard
            key={l.id}
            href={`/shop/listing/${l.id}`}
            photo={photo.src}
            photoAlt={photo.alt}
            name={l.item_name}
            shop={l.store.name}
            warning={soldOut ? "Sold out" : l.quantity <= 3 ? `Only ${l.quantity} left` : undefined}
            meta={`Until ${formatTime(l.pickup_end)}`}
            price={formatMoney(l.price_vnd, l.currency)}
            comparePrice={pct > 0 ? formatMoney(l.regular_price_vnd, l.currency) : undefined}
            discountLabel={pct > 0 ? `-${pct}%` : undefined}
            onAdd={soldOut ? undefined : () => add(l)}
          />
        );
      })}
    </div>
  );
}

/* ---------- Stores ---------- */

export function Rating({ avg, count }: { avg: number; count: number }) {
  if (count === 0) return <span>No reviews yet</span>;
  return (
    <span>
      <span aria-hidden="true">★ </span>
      {avg.toFixed(1)} <span aria-hidden="true">({count})</span>
      <span className="sr-only"> rated {avg.toFixed(1)} out of 5 from {count} reviews</span>
    </span>
  );
}

/** Heart toggle for a store. */
export function FavoriteHeart({
  storeId,
  storeName,
  isFavorite,
  onChange,
}: {
  storeId: number;
  storeName: string;
  isFavorite: boolean;
  onChange?: (next: boolean) => void;
}) {
  const toast = useToast();
  const [on, setOn] = useState(isFavorite);
  const [busy, setBusy] = useState(false);
  useEffect(() => setOn(isFavorite), [isFavorite]);

  async function toggle() {
    const next = !on;
    setOn(next);
    setBusy(true);
    try {
      await setFavorite(storeId, next);
      toast.show(next ? "Added to favorites" : "Removed from favorites");
      onChange?.(next);
    } catch (e) {
      setOn(!next);
      toast.show(errorMessage(e), { tone: "error" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <button type="button" className={styles.heart} aria-pressed={on} aria-label={`Favorite ${storeName}`} disabled={busy} onClick={toggle}>
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />
      </svg>
    </button>
  );
}

export function StoreTile({
  store,
  onFavoriteChange,
  current,
}: {
  store: ShopStore;
  onFavoriteChange?: (next: boolean) => void;
  current?: boolean;
}) {
  const photo = photoForStore(store);
  return (
    <article className={styles.storeCard} aria-current={current ? "true" : undefined}>
      <div className={styles.storePic}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo.path} alt={altFor(photo)} loading="lazy" />
        <span className={styles.heartSlot}>
          <FavoriteHeart storeId={store.id} storeName={store.name} isFavorite={store.is_favorite} onChange={onFavoriteChange} />
        </span>
      </div>
      <h3 className={styles.storeName}>
        <Link href={`/shop/stores/${store.id}`}>{store.name}</Link>
      </h3>
      <p className={styles.storeLine}>
        {store.district} · <Rating avg={store.rating_avg} count={store.rating_count} />
      </p>
      <p className={styles.storeMeta}>
        {store.active_listings === 0 ? "Nothing listed now" : `${store.active_listings} listed now`} · until {clockFromHm(store.closing_time)}
      </p>
    </article>
  );
}

export function StoreGrid({
  stores,
  onFavoriteChange,
}: {
  stores: ShopStore[];
  onFavoriteChange?: (id: number, next: boolean) => void;
}) {
  return (
    <div className="listing-grid">
      {stores.map((s) => (
        <StoreTile key={s.id} store={s} onFavoriteChange={(n) => onFavoriteChange?.(s.id, n)} />
      ))}
    </div>
  );
}
