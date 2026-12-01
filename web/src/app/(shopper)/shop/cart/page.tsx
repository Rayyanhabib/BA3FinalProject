"use client";

import { useCallback, useEffect, useState } from "react";
import { Button, EmptyState, ErrorMessage, Price } from "@/components/ui";
import { errorMessage } from "@/lib/api";
import { formatDate, formatTime, formatVnd } from "@/lib/format";
import type { Cart } from "@/lib/types";
import { ShopStyles, changeQuantity, groupByStore, loadCart, removeLine } from "./_shared";

export default function CartPage() {
  const [cart, setCart] = useState<Cart | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setError(null);
    loadCart().then(setCart).catch((e) => setError(errorMessage(e)));
  }, []);
  useEffect(load, [load]);

  async function run(action: (c: Cart) => Promise<Cart>) {
    if (!cart) return;
    setBusy(true);
    setError(null);
    try {
      setCart(await action(cart));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const unavailable = cart?.lines.filter((l) => !l.available) ?? [];
  const available = cart?.lines.filter((l) => l.available) ?? [];

  return (
    <>
      <ShopStyles />
      <h1>Your cart</h1>
      <p className="muted">Demo data. Pay and pick up in store; nothing here is real.</p>

      {error && <ErrorMessage message={error} onRetry={cart ? undefined : load} />}
      {!cart && !error && <p role="status">Loading your cart...</p>}

      {cart && cart.lines.length === 0 && (
        <EmptyState title="Your cart is empty" action={<Button href="/shop/browse">Browse offers</Button>}>
          Add a discounted item from a nearby store to get started.
        </EmptyState>
      )}

      {cart && cart.lines.length > 0 && (
        <>
          {unavailable.length > 0 && (
            <div className="sh-notice" role="alert">
              {unavailable.map((l) => (
                <p key={l.listing_id}>
                  {l.item_name} from {l.store_name} is sold out or has expired. You can continue without it.
                </p>
              ))}
            </div>
          )}

          {groupByStore(cart.lines).map((g) => (
            <section key={g.storeId} aria-labelledby={`store-${g.storeId}`}>
              <h2 id={`store-${g.storeId}`} style={{ fontSize: "1.1rem" }}>
                {g.storeName}
              </h2>
              <ul className="sh-lines">
                {g.lines.map((l) => (
                  <li key={l.listing_id} className="sh-line">
                    <div className="sh-line-top">
                      <div>
                        <h3>{l.item_name}</h3>
                        <p className="muted" style={{ margin: 0, fontSize: ".9rem" }}>
                          {l.available ? (
                            <>
                              Pick up by {formatTime(l.pickup_end)}, {formatDate(l.pickup_end)}
                            </>
                          ) : (
                            <strong>Sold out or expired</strong>
                          )}
                        </p>
                      </div>
                      <Price price={l.price_vnd} />
                    </div>
                    <div className="sh-line-top">
                      {l.available ? (
                        <div className="sh-qty" role="group" aria-label={`Quantity of ${l.item_name}`}>
                          <button
                            type="button"
                            aria-label={`Fewer ${l.item_name}`}
                            disabled={busy || l.quantity <= 1}
                            onClick={() => run((c) => changeQuantity(c, l.listing_id, l.quantity - 1))}
                          >
                            −
                          </button>
                          <output aria-live="polite">{l.quantity}</output>
                          <button
                            type="button"
                            aria-label={`More ${l.item_name}`}
                            disabled={busy}
                            onClick={() => run((c) => changeQuantity(c, l.listing_id, l.quantity + 1))}
                          >
                            +
                          </button>
                        </div>
                      ) : (
                        <span />
                      )}
                      <div className="sh-actions" style={{ alignItems: "center" }}>
                        {l.available && <strong>{formatVnd(l.line_total_vnd)}</strong>}
                        <Button
                          variant="ghost"
                          disabled={busy}
                          aria-label={`Remove ${l.item_name}`}
                          onClick={() => run((c) => removeLine(c, l.listing_id))}
                        >
                          Remove
                        </Button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}

          <div className="sh-total">
            <span>Total</span>
            <span>{formatVnd(cart.total_vnd)}</span>
          </div>
          <div className="sh-actions">
            <Button href="/shop/checkout" disabled={available.length === 0} aria-disabled={available.length === 0}>
              {unavailable.length > 0 ? "Continue without sold-out items" : "Go to checkout"}
            </Button>
            <Button variant="secondary" href="/shop/browse">
              Keep browsing
            </Button>
          </div>
        </>
      )}
    </>
  );
}
