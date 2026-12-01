"use client";

// Pieces shared by the shopper browsing pages (home, browse, stores, favorites, listing).
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Button, ErrorMessage, Price, Skeleton, Stepper, useToast } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { altFor, imageByKey, imageFor, type FoodImage, type ImageTag } from "@/lib/images";
import type { ShopListing, ShopStore } from "@/lib/types";
import { addListingToCart } from "../cart/_shared";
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

const ITEM_PHOTOS: [string, string][] = [
  ["banh mi", "banh-mi-closeup"],
  ["banh bao", "banh-bao"],
  ["banh cuon", "goi-cuon"],
  ["goi cuon", "goi-cuon-plate"],
  ["xoi", "xoi-rainbow"],
  ["che", "che-bowls"],
  ["com suon", "com-tam"],
  ["com", "meal-box"],
  ["salad", "fresh-food-shelf"],
  ["pho", "community-soup"],
];
const CATEGORY_TAG: Record<string, ImageTag> = {
  bread: "bread",
  rice: "rice",
  noodle: "hot-counter",
  sticky: "xoi",
  dessert: "che",
  salad: "fresh",
};

/** A photo that fits the dish: by name first, then by category. */
export function photoForListing(l: ShopListing): FoodImage {
  const name = l.item_name.toLowerCase();
  for (const [word, key] of ITEM_PHOTOS) {
    if (name.includes(word)) {
      const found = imageByKey(key);
      if (found) return found;
    }
  }
  return imageFor(CATEGORY_TAG[l.category] ?? "fresh", l.id);
}

const STORE_TAG: Record<string, ImageTag> = {
  bakery: "storefront",
  rice: "boxed-meal",
  dessert: "che",
  salad: "shelf",
  noodle: "hot-counter",
};
export function photoForStore(s: ShopStore): FoodImage {
  return imageFor(STORE_TAG[s.category] ?? "fresh", s.id);
}

const clockFmt = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Ho_Chi_Minh" });
/** "8:00 pm" */
export function clock(iso: string): string {
  return clockFmt.format(new Date(iso)).replace(/[  ]/g, " ").toLowerCase();
}
/** "21:00" to "9:00 pm" */
export function clockFromHm(hm: string): string {
  const [h, m] = hm.split(":").map(Number);
  const d = new Date(2000, 0, 1, h, m || 0);
  return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).replace(/[  ]/g, " ").toLowerCase();
}

function ClockIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
      <path d="M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm0 4v4l3 2" />
    </svg>
  );
}
export function TimeChip({ children }: { children: React.ReactNode }) {
  return (
    <span className={styles.timeChip}>
      <ClockIcon />
      {children}
    </span>
  );
}

/* ---------- Navigation ---------- */

export function SectionPills() {
  const pathname = usePathname();
  const links = [
    { href: "/shop", label: "Home" },
    { href: "/shop/browse", label: "Browse" },
    { href: "/shop/stores", label: "Stores" },
    { href: "/shop/favorites", label: "Favorites" },
  ];
  return (
    <nav aria-label="Shopping sections" className={styles.pills}>
      {links.map((l) => (
        <Link key={l.href} href={l.href} className={styles.pill} aria-current={pathname === l.href ? "page" : undefined}>
          {l.label}
        </Link>
      ))}
    </nav>
  );
}

/* ---------- Loading ---------- */

export function SkeletonTiles({ count = 6 }: { count?: number }) {
  return (
    <ul className={styles.grid} aria-busy="true" aria-label="Loading">
      {Array.from({ length: count }, (_, i) => (
        <li key={i}>
          <Skeleton height={236} radius={12} />
        </li>
      ))}
    </ul>
  );
}

/* ---------- Listing tiles ---------- */

export function ListingTile({ listing, index = 0, onSelect }: { listing: ShopListing; index?: number; onSelect: (listing: ShopListing, trigger: HTMLButtonElement) => void }) {
  const photo = photoForListing(listing);
  const low = listing.quantity > 0 && listing.quantity <= 3;
  return (
    <article className={styles.tile} data-tone={index % 4}>
      <button
        className={styles.tileHit}
        type="button"
        aria-haspopup="dialog"
        aria-label={`View ${listing.item_name} at ${listing.store.name}`}
        onClick={(event) => onSelect(listing, event.currentTarget)}
      >
        <span className="sr-only">View item details</span>
      </button>
      <div className={styles.blob}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo.path} alt={altFor(photo)} width={photo.width} height={photo.height} loading="lazy" />
      </div>
      <button
        className={styles.quickAdd}
        type="button"
        aria-haspopup="dialog"
        aria-label={`View and add ${listing.item_name}`}
        onClick={(event) => onSelect(listing, event.currentTarget)}
      >
        <span aria-hidden="true">+</span>
      </button>
      <h3 className={styles.tileName}>
        {listing.item_name}
      </h3>
      <p className={styles.tileStore}>{listing.store.name}</p>
      <TimeChip>Pickup until {clock(listing.pickup_end)}</TimeChip>
      <div className={styles.tileFoot}>
        <span className={styles.priceBox}>
          <Price price={listing.price_vnd} regular={listing.regular_price_vnd} />
        </span>
        {low && <span className={styles.low}>Only {listing.quantity} left</span>}
      </div>
    </article>
  );
}

export function ListingGrid({ listings, layout = "grid" }: { listings: ShopListing[]; layout?: "grid" | "rail" }) {
  const [selected, setSelected] = useState<ShopListing | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const close = useCallback(() => setSelected(null), []);

  return (
    <>
      <ul className={`${styles.grid} ${layout === "rail" ? styles.rail : ""}`}>
        {listings.map((l, i) => (
          <li key={l.id}>
            <ListingTile
              listing={l}
              index={i}
              onSelect={(item, trigger) => {
                triggerRef.current = trigger;
                setSelected(item);
              }}
            />
          </li>
        ))}
      </ul>
      <ListingQuickView listing={selected} onClose={close} triggerRef={triggerRef} />
    </>
  );
}

function ListingQuickView({
  listing,
  onClose,
  triggerRef,
}: {
  listing: ShopListing | null;
  onClose: () => void;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
}) {
  const titleId = useId();
  const panelRef = useRef<HTMLElement>(null);
  const toast = useToast();
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);
  const [added, setAdded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!listing) return;
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panelRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
        return;
      }
      if (event.key !== "Tab" || !panelRef.current) return;
      const targets = panelRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      const first = targets.item(0);
      const last = targets.item(targets.length - 1);
      if (!first || !last) return;
      if (event.shiftKey && (document.activeElement === first || document.activeElement === panelRef.current)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = oldOverflow;
      triggerRef.current?.focus();
    };
  }, [listing, onClose, triggerRef]);

  useEffect(() => {
    if (!listing) return;
    setQty(listing.in_cart ? Math.min(listing.in_cart, listing.quantity) : 1);
    setAdded(false);
    setError(null);
  }, [listing]);

  if (!listing) return null;
  const photo = photoForListing(listing);
  const soldOut = listing.quantity <= 0;

  async function addToCart() {
    if (!listing) return;
    setBusy(true);
    setError(null);
    try {
      await addListingToCart(listing, qty);
      setAdded(true);
      toast.show("Added to cart", { tone: "success" });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.quickBackdrop} onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section
        className={styles.quickPanel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        ref={panelRef}
      >
        <header className={styles.quickHead}>
          <h2 id={titleId}>Item details</h2>
          <button type="button" className={styles.quickClose} onClick={onClose}>Close</button>
        </header>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={styles.quickPhoto} src={photo.path} alt={altFor(photo)} width={photo.width} height={photo.height} />
        <div className={styles.quickBody}>
          <TimeChip>Pickup until {clock(listing.pickup_end)}</TimeChip>
          <h2 className={styles.quickName}>{listing.item_name}</h2>
          <Link href={`/shop/stores/${listing.store.id}`} className={styles.storeLink}>
            {listing.store.name}, {listing.store.district}
          </Link>
          <p className={styles.about}>
            Made fresh today. Reserve it at a lower price and pick it up between {clock(listing.pickup_start)} and {clock(listing.pickup_end)}.
          </p>
          <p className={styles.quickStock}>{soldOut ? "Sold out" : listing.quantity <= 3 ? `Only ${listing.quantity} left` : `${listing.quantity} available`}</p>
          {!soldOut && (
            <div className={styles.qtyRow}>
              <strong>How many?</strong>
              <Stepper value={qty} onChange={setQty} min={1} max={listing.quantity} label="Quantity" />
            </div>
          )}
          {error && <ErrorMessage message={error} onRetry={addToCart} />}
          {added && <p role="status" className={styles.cartNotice}>Added. <Link href="/shop/cart">View your cart</Link></p>}
          <p className={styles.small}>Prices are examples for this prototype. No real payment happens.</p>
        </div>
        <footer className={styles.quickFooter}>
          <Price price={listing.price_vnd * qty} regular={listing.regular_price_vnd * qty} />
          <Button onClick={addToCart} disabled={busy || soldOut}>
            {soldOut ? "Sold out" : busy ? "Adding…" : added ? "Update cart" : "Add to cart"}
          </Button>
        </footer>
      </section>
    </div>
  );
}

/* ---------- Stores ---------- */

export function Rating({ avg, count }: { avg: number; count: number }) {
  if (count === 0) return <span>No reviews yet</span>;
  return (
    <span className={styles.stars}>
      <span aria-hidden="true">★ </span>
      {avg.toFixed(1)} <span aria-hidden="true">({count})</span>
      <span className="sr-only"> rated {avg.toFixed(1)} out of 5 from {count} reviews</span>
    </span>
  );
}

/** Heart toggle for a store, with a small pop when it turns on. */
export function FavoriteHeart({
  storeId,
  storeName,
  isFavorite,
  onChange,
  big,
}: {
  storeId: number;
  storeName: string;
  isFavorite: boolean;
  onChange?: (next: boolean) => void;
  big?: boolean;
}) {
  const toast = useToast();
  const [on, setOn] = useState(isFavorite);
  const [busy, setBusy] = useState(false);
  const [pop, setPop] = useState(0);
  useEffect(() => setOn(isFavorite), [isFavorite]);

  async function toggle() {
    const next = !on;
    setOn(next);
    if (next) setPop((n) => n + 1);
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
    <button
      type="button"
      className={`${styles.heart} ${big ? styles.heartBig : ""}`}
      aria-pressed={on}
      aria-label={`Favorite ${storeName}`}
      disabled={busy}
      onClick={toggle}
    >
      <svg key={pop} className={pop > 0 && on ? styles.popped : undefined} width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />
      </svg>
    </button>
  );
}

export function StoreTile({
  store,
  index = 0,
  onFavoriteChange,
  current,
}: {
  store: ShopStore;
  index?: number;
  onFavoriteChange?: (next: boolean) => void;
  current?: boolean;
}) {
  const photo = photoForStore(store);
  return (
    <article className={`${styles.tile} ${styles.storeTile}`} data-tone={index % 3} aria-current={current ? "true" : undefined}>
      <div className={styles.blob}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo.path} alt={altFor(photo)} width={photo.width} height={photo.height} loading="lazy" />
      </div>
      <span className={styles.heartSlot}>
        <FavoriteHeart storeId={store.id} storeName={store.name} isFavorite={store.is_favorite} onChange={onFavoriteChange} />
      </span>
      <h3 className={styles.tileName}>
        <Link href={`/shop/stores/${store.id}`}>{store.name}</Link>
      </h3>
      <p className={styles.tileStore}>
        {store.district} · <Rating avg={store.rating_avg} count={store.rating_count} />
      </p>
      <TimeChip>Open until {clockFromHm(store.closing_time)}</TimeChip>
      <p className={styles.tileStore}>
        <strong>{store.active_listings === 0 ? "Nothing listed now" : `${store.active_listings} listed now`}</strong>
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
    <ul className={`${styles.grid} stagger`}>
      {stores.map((s, i) => (
        <li key={s.id}>
          <StoreTile store={s} index={i} onFavoriteChange={(n) => onFavoriteChange?.(s.id, n)} />
        </li>
      ))}
    </ul>
  );
}
