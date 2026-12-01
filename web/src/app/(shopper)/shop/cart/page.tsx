"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button, EmptyState, ErrorMessage, PageHeader, Price, Skeleton, Stepper, StickyActionBar, useToast } from "@/components/ui";
import { errorMessage } from "@/lib/api";
import { formatDate, formatTime, formatVnd } from "@/lib/format";
import type { Cart, CartLine } from "@/lib/types";
import { Thumb } from "./_components/parts";
import { changeQuantity, groupByStore, loadCart, removeLine, restoreLine } from "./_shared";
import s from "./shop.module.css";

export default function CartPage() {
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
    toast.show(`${line.item_name} is back in your cart`, { tone: "success" });
  }

  const unavailable = cart?.lines.filter((l) => !l.available) ?? [];
  const available = cart?.lines.filter((l) => l.available) ?? [];
  const count = available.reduce((n, l) => n + l.quantity, 0);

  return (
    <>
      <PageHeader title="Your cart" subtitle="Reserve now, then pick it up fresh at the store." backHref="/shop/browse" />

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
          {[0, 1, 2].map((i) => (
            <div key={i} className={s.line} style={{ animation: "none" }}>
              <Skeleton width={80} height={80} radius={16} />
              <div className={s.lineBody}>
                <Skeleton width="70%" height={18} />
                <Skeleton width="50%" height={14} />
                <Skeleton width="100%" height={44} radius={999} />
              </div>
            </div>
          ))}
        </div>
      )}

      {cart && cart.lines.length === 0 && (
        <EmptyState title="Your cart is empty" action={<Button href="/shop/browse">Browse offers</Button>}>
          Add a discounted item from a nearby store to get started.
        </EmptyState>
      )}

      {cart && cart.lines.length > 0 && (
        <>
          {unavailable.length > 0 && (
            <div className={s.notice} role="alert">
              {unavailable.map((l) => (
                <p key={l.listing_id}>
                  {l.item_name} from {l.store_name} is sold out or has expired. You can continue without it.
                </p>
              ))}
            </div>
          )}

          {groupByStore(cart.lines).map((g) => (
            <section key={g.storeId} aria-labelledby={`store-${g.storeId}`}>
              <h2 id={`store-${g.storeId}`} className={s.sectionTitle}>
                <span className={s.storeTag}>{g.storeName}</span>
              </h2>
              <ul className={`${s.list} stagger`}>
                {g.lines.map((l) => (
                  <li key={l.listing_id} className={`${s.line}${l.available ? "" : ` ${s.gone}`}`}>
                    <Thumb name={l.item_name} seed={l.listing_id} />
                    <div className={s.lineBody}>
                      <h3 className={s.lineTitle}>{l.item_name}</h3>
                      <p className={s.lineMeta}>
                        {l.available ? (
                          <>
                            <Price price={l.price_vnd} /> each. Pick up by {formatTime(l.pickup_end)}, {formatDate(l.pickup_end)}
                          </>
                        ) : (
                          <strong>Sold out or expired</strong>
                        )}
                      </p>
                      <div className={s.lineBottom}>
                        {l.available ? (
                          <>
                            <Stepper
                              label={`Quantity of ${l.item_name}`}
                              value={l.quantity}
                              min={1}
                              disabled={busy}
                              onChange={(q) => run((c) => changeQuantity(c, l.listing_id, q))}
                            />
                            <span className={s.lineTotal}>{formatVnd(l.line_total_vnd)}</span>
                          </>
                        ) : (
                          <span />
                        )}
                      </div>
                      <div>
                        <button
                          type="button"
                          className={s.remove}
                          disabled={busy}
                          aria-label={`Remove ${l.item_name}`}
                          onClick={() => remove(l)}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}

          <div style={{ marginTop: "var(--sp-6)" }}>
            <Button variant="ghost" href="/shop/browse">
              + Add more food
            </Button>
          </div>

          <div className="action-spacer" />
          <StickyActionBar
            price={<span className={s.lineTotal}>{formatVnd(cart.total_vnd)}</span>}
            note={`${count} ${count === 1 ? "item" : "items"}${unavailable.length > 0 ? ", sold-out items left out" : ""}`}
          >
            {available.length > 0 ? (
              <Button href="/shop/checkout">Checkout</Button>
            ) : (
              <Button disabled>Checkout</Button>
            )}
          </StickyActionBar>
        </>
      )}
    </>
  );
}
