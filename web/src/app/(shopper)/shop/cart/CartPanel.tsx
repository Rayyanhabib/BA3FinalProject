"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button, EmptyState, ErrorMessage, ListingCard, Skeleton, Stepper, useToast } from "@/components/ui";
import { errorMessage } from "@/lib/api";
import { useLocation } from "@/lib/location";
import { discountPct, formatMoney, formatTime } from "@/lib/format";
import type { Cart, CartLine, ShopListing } from "@/lib/types";
import { loadListing, loadListings, loadStore } from "../browse/_data";
import { Thumb } from "./_components/parts";
import { CART_CHANGED, addListingToCart, changeQuantity, groupByStore, loadCart, photoFor, removeLine, restoreLine } from "./_shared";
import s from "./shop.module.css";

/** Listing categories that go with each kind of store, used when a sold-out item no longer has a listing. */
const STORE_CATEGORY: Record<string, string> = { bakery: "bread", rice: "rice", dessert: "dessert", salad: "salad", noodle: "noodle" };

/** Other in-stock listings like the one that went away: same category, else same kind of store. */
async function findSimilar(line: CartLine, region?: string): Promise<ShopListing[]> {
  let category = "";
  try {
    category = (await loadListing(line.listing_id)).category;
  } catch {
    try {
      category = STORE_CATEGORY[(await loadStore(line.store_id)).category] ?? "";
    } catch {
      category = "";
    }
  }
  const rows = await loadListings({ category: category || undefined, sort: "discount", region });
  return rows.filter((l) => l.id !== line.listing_id && l.quantity > 0 && (l.currency ?? "USD") === (line.currency ?? "USD")).slice(0, 8);
}

function SimilarRow({ line, onAdded }: { line: CartLine; onAdded: () => void }) {
  const toast = useToast();
  const { region } = useLocation();
  const regionId = region?.id;
  const [items, setItems] = useState<ShopListing[] | null>(null);
  useEffect(() => {
    let cancelled = false;
    findSimilar(line, regionId).then((r) => !cancelled && setItems(r)).catch(() => !cancelled && setItems([]));
    return () => {
      cancelled = true;
    };
  }, [line, regionId]);

  async function add(l: ShopListing) {
    try {
      await addListingToCart(l, 1);
      toast.show(`${l.item_name} added`, { tone: "success" });
      onAdded();
    } catch (e) {
      toast.show(errorMessage(e), { tone: "error" });
    }
  }

  if (!items) return <Skeleton height={190} radius={22} />;
  if (items.length === 0) return <p className="muted">Nothing similar is listed right now.</p>;
  return (
    <ul className={s.similar} aria-label={`Similar to ${line.item_name}`}>
      {items.map((l) => {
        const photo = photoFor(l.item_name, l.id, l.category);
        const pct = l.regular_price_vnd > l.price_vnd ? discountPct(l.regular_price_vnd, l.price_vnd) : 0;
        return (
          <li key={l.id}>
            <ListingCard
              photo={photo.src}
              photoAlt={photo.alt}
              name={l.item_name}
              shop={l.store.name}
              price={formatMoney(l.price_vnd, l.currency)}
              comparePrice={pct > 0 ? formatMoney(l.regular_price_vnd, l.currency) : undefined}
              discountLabel={pct > 0 ? `-${pct}%` : undefined}
              onAdd={() => add(l)}
            />
          </li>
        );
      })}
    </ul>
  );
}

/** Cart state shared by the list and the footer, so the drawer can pin the footer below the scrolling list. */
export function useCartModel() {
  const toast = useToast();
  const [cart, setCart] = useState<Cart | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [undo, setUndo] = useState<CartLine | null>(null);
  const timer = useRef<number | null>(null);

  const load = useCallback(() => {
    setError(null);
    loadCart().then(setCart).catch((e) => setError(errorMessage(e)));
  }, []);
  useEffect(load, [load]);
  useEffect(() => {
    window.addEventListener(CART_CHANGED, load);
    return () => window.removeEventListener(CART_CHANGED, load);
  }, [load]);
  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current); }, []);

  async function run(action: (c: Cart) => Promise<Cart>) {
    if (!cart) return;
    setBusy(true);
    setError(null);
    try {
      setCart(await action(cart));
    } catch (e) {
      toast.show(errorMessage(e), { tone: "error" });
    } finally {
      setBusy(false);
    }
  }

  async function remove(line: CartLine) {
    await run((c) => removeLine(c, line.listing_id));
    setUndo(line);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setUndo(null), 6000);
  }

  async function undoRemove() {
    const line = undo;
    setUndo(null);
    if (!line) return;
    await run((c) => restoreLine(c, line));
  }

  const available = cart?.lines.filter((l) => l.available) ?? [];
  const gone = cart?.lines.filter((l) => !l.available) ?? [];
  const count = available.reduce((n, l) => n + l.quantity, 0);
  return { cart, error, busy, undo, load, run, remove, undoRemove, available, gone, count };
}
export type CartModel = ReturnType<typeof useCartModel>;

/** The items. Scrolls inside whatever holds it. */
export function CartList({ m, onNavigate }: { m: CartModel; onNavigate?: () => void }) {
  const { cart, error, busy, undo, load, run, remove, undoRemove, available, gone } = m;
  const [similarFor, setSimilarFor] = useState<number | null>(null);

  return (
    <div className={s.panel}>
      {error && <ErrorMessage message={error} onRetry={load} />}

      {undo && (
        <div className={s.undo} role="status">
          <span>Removed {undo.item_name}</span>
          <button type="button" className={s.undoBtn} onClick={undoRemove}>
            Undo
          </button>
        </div>
      )}

      {!cart && !error && (
        <div className={s.stackSm} role="status" aria-label="Loading your cart">
          <Skeleton height={120} radius={22} />
          <Skeleton height={120} radius={22} />
        </div>
      )}

      {cart && cart.lines.length === 0 && (
        <EmptyState title="Your cart is empty" action={<Button href="/shop/browse" onClick={onNavigate}>Browse food</Button>}>
          Add something from a nearby store.
        </EmptyState>
      )}

      {cart && cart.lines.length > 0 && (
        <div className={s.stackSm}>
            {groupByStore(available).map((g) => (
              <section key={g.storeId} className={s.group} aria-labelledby={`store-${g.storeId}`}>
                <h2 id={`store-${g.storeId}`} className={s.groupTitle}>
                  {g.storeName}
                </h2>
                {g.lines.map((l) => (
                  <div key={l.listing_id} className={s.line}>
                    <Thumb name={l.item_name} seed={l.listing_id} />
                    <div className={s.lineBody}>
                      <h3 className={s.lineTitle}>{l.item_name}</h3>
                      <p className={s.lineMeta}>
                        {formatMoney(l.price_vnd, l.currency)} · until {formatTime(l.pickup_end)}
                      </p>
                      <div className={s.lineBottom}>
                        <div className={s.miniStepper}>
                          <Stepper
                            label={`Quantity of ${l.item_name}`}
                            value={l.quantity}
                            min={1}
                            disabled={busy}
                            onChange={(q) => run((c) => changeQuantity(c, l.listing_id, q))}
                          />
                        </div>
                        <span className={s.lineTotal}>{formatMoney(l.line_total_vnd, l.currency)}</span>
                        <button type="button" className={s.remove} disabled={busy} aria-label={`Remove ${l.item_name}`} onClick={() => remove(l)}>
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </section>
            ))}

            {gone.length > 0 && (
              <section className={`${s.group} ${s.goneGroup}`} aria-labelledby="gone-h">
                <h2 id="gone-h" className={s.groupTitle}>
                  No longer available
                </h2>
                {gone.map((l) => (
                  <div key={l.listing_id}>
                    <div className={`${s.line} ${s.gone}`}>
                      <Thumb name={l.item_name} seed={l.listing_id} />
                      <div className={s.lineBody}>
                        <h3 className={s.lineTitle}>{l.item_name}</h3>
                        <p className={s.lineMeta}>{l.store_name}</p>
                        <div className={s.lineBottom}>
                          <Button
                            variant="secondary"
                            size="sm"
                            aria-expanded={similarFor === l.listing_id}
                            onClick={() => setSimilarFor(similarFor === l.listing_id ? null : l.listing_id)}
                          >
                            Find similar
                          </Button>
                          <button type="button" className={s.remove} disabled={busy} aria-label={`Remove ${l.item_name}`} onClick={() => remove(l)}>
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                    {similarFor === l.listing_id && (
                      <SimilarRow
                        line={l}
                        onAdded={() => {
                          setSimilarFor(null);
                        }}
                      />
                    )}
                  </div>
                ))}
              </section>
            )}
        </div>
      )}
    </div>
  );
}

/** Total and Checkout. Pinned at the bottom of the drawer. */
export function CartFooter({ m, onCheckout }: { m: CartModel; onCheckout?: () => void }) {
  const { cart, available, count } = m;
  if (!cart || cart.lines.length === 0) return null;
  return (
    <div className={s.panelFoot}>
      <div className={s.footRow}>
        <span className={s.footLabel}>
          Total · {count} {count === 1 ? "item" : "items"}
        </span>
        <span className={s.footTotal}>{formatMoney(cart.total_vnd, available[0]?.currency)}</span>
      </div>
      <div className={s.footBtn}>
        {available.length > 0 ? (
          <Button href="/shop/checkout" onClick={onCheckout}>
            Checkout
          </Button>
        ) : (
          <Button disabled>Checkout</Button>
        )}
      </div>
    </div>
  );
}

/** Full-page version (deep link and fallback). */
export function CartPanel() {
  const m = useCartModel();
  return (
    <>
      <CartList m={m} />
      <CartFooter m={m} />
    </>
  );
}
