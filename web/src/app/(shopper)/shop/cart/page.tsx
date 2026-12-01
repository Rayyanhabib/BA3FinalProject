"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button, Card, EmptyState, ErrorMessage, PageHeader, Skeleton, Stepper, StickyActionBar, useToast } from "@/components/ui";
import { errorMessage } from "@/lib/api";
import { formatMoney, formatTime } from "@/lib/format";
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
      <PageHeader title="Cart" />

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
            <div key={i} className={s.line} >
              <Skeleton width={72} height={72} radius={14} />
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
        <EmptyState title="Your cart is empty" action={<Button href="/shop/browse">Browse food</Button>}>
          Add something from a nearby store.
        </EmptyState>
      )}

      {cart && cart.lines.length > 0 && (
        <>
          {unavailable.length > 0 && (
            <div className={s.notice} role="alert">
              {unavailable.map((l) => (
                <p key={l.listing_id}>
                  {l.item_name} is sold out. You can check out without it.
                </p>
              ))}
            </div>
          )}

          <div className={s.stack}>
            {groupByStore(cart.lines).map((g) => (
              <Card key={g.storeId} as="section">
                <div className={s.storeBlock}>
                  <h2 id={`store-${g.storeId}`}>{g.storeName}</h2>
                  {g.lines.map((l) => (
                    <div key={l.listing_id} className={`${s.line}${l.available ? "" : ` ${s.gone}`}`}>
                      <Thumb name={l.item_name} seed={l.listing_id} />
                      <div className={s.lineBody}>
                        <h3 className={s.lineTitle}>{l.item_name}</h3>
                        <p className={s.lineMeta}>
                          {l.available ? `${formatMoney(l.price_vnd)} each · until ${formatTime(l.pickup_end)}` : <strong>Sold out</strong>}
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
                              <span className={s.lineTotal}>{formatMoney(l.line_total_vnd)}</span>
                            </>
                          ) : (
                            <span />
                          )}
                          <button type="button" className={s.remove} disabled={busy} aria-label={`Remove ${l.item_name}`} onClick={() => remove(l)}>
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            ))}
          </div>

          <div className="action-spacer" />
          <StickyActionBar
            price={<span className={s.lineTotal}>{formatMoney(cart.total_vnd)}</span>}
            note={`${count} ${count === 1 ? "item" : "items"}`}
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
