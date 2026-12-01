"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Button, Card, EmptyState, ErrorMessage } from "@/components/ui";
import { ApiError, errorMessage } from "@/lib/api";
import { formatDate, formatTime, formatVnd, formatWindow } from "@/lib/format";
import type { Cart, ShopOrder } from "@/lib/types";
import {
  OrderItems,
  PickupCode,
  ShopStyles,
  groupByStore,
  loadCart,
  pickupSlots,
  placeOrders,
  removeLine,
} from "../cart/_shared";

type Step = "pickup" | "payment" | "done";
const STEPS: { id: Step; label: string }[] = [
  { id: "pickup", label: "1. Pickup time" },
  { id: "payment", label: "2. Demo payment" },
  { id: "done", label: "3. Confirmation" },
];

export default function CheckoutPage() {
  const [cart, setCart] = useState<Cart | null>(null);
  const [step, setStep] = useState<Step>("pickup");
  const [pickup, setPickup] = useState<Record<string, string>>({});
  const [orders, setOrders] = useState<ShopOrder[]>([]);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [problem, setProblem] = useState<{ listingId: number | null; message: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setError(null);
    loadCart().then(setCart).catch((e) => setError(errorMessage(e)));
  }, []);
  useEffect(load, [load]);

  const lines = useMemo(() => cart?.lines.filter((l) => l.available) ?? [], [cart]);
  const skipped = cart?.lines.filter((l) => !l.available) ?? [];
  const groups = useMemo(() => groupByStore(lines), [lines]);
  const total = lines.reduce((s, l) => s + l.line_total_vnd, 0);

  // Default each store to its first free slot.
  useEffect(() => {
    setPickup((prev) => {
      const next = { ...prev };
      for (const g of groups) {
        const slots = pickupSlots(g.pickupEnd);
        if (!next[g.storeId] || !slots.includes(next[g.storeId])) next[g.storeId] = slots[0] ?? "";
      }
      return next;
    });
  }, [groups]);

  const noSlot = groups.some((g) => pickupSlots(g.pickupEnd).length === 0);

  async function pay() {
    if (!cart) return;
    setBusy(true);
    setError(null);
    setProblem(null);
    try {
      const res = await placeOrders(cart, pickup);
      setOrders(res.orders);
      setNote(res.payment_note);
      setStep("done");
    } catch (e) {
      if (e instanceof ApiError && (e.code === "sold_out" || e.code === "expired")) {
        const id = Number(e.fields?.listing_id);
        setProblem({ listingId: Number.isFinite(id) ? id : null, message: e.message });
        setStep("pickup");
      } else {
        setError(errorMessage(e));
      }
    } finally {
      setBusy(false);
    }
  }

  async function continueWithout() {
    if (!cart || problem?.listingId == null) return;
    setBusy(true);
    try {
      setCart(await removeLine(cart, problem.listingId));
      setProblem(null);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <ShopStyles />
      <h1>Checkout</h1>
      <ol className="sh-steps" aria-label="Checkout steps">
        {STEPS.map((s) => (
          <li key={s.id} aria-current={s.id === step ? "step" : undefined}>
            {s.label}
          </li>
        ))}
      </ol>

      {error && <ErrorMessage message={error} onRetry={cart ? undefined : load} />}
      {!cart && !error && <p role="status">Loading...</p>}

      {problem && (
        <div className="sh-notice" role="alert">
          <p>{problem.message}</p>
          <p>Nothing was charged and the rest of your cart is kept.</p>
          {problem.listingId != null && (
            <Button variant="secondary" disabled={busy} onClick={continueWithout}>
              Continue without it
            </Button>
          )}
        </div>
      )}

      {cart && lines.length === 0 && step !== "done" && (
        <EmptyState title="Nothing to check out" action={<Button href="/shop/browse">Browse offers</Button>}>
          Your cart has no available items.
        </EmptyState>
      )}

      {cart && lines.length > 0 && step === "pickup" && (
        <>
          {skipped.length > 0 && (
            <div className="sh-notice" role="status">
              {skipped.map((l) => (
                <p key={l.listing_id}>
                  {l.item_name} from {l.store_name} is sold out or expired, so it is left out of this order.
                </p>
              ))}
            </div>
          )}
          <div className="sh-stack">
            {groups.map((g) => {
              const slots = pickupSlots(g.pickupEnd);
              return (
                <Card key={g.storeId} title={g.storeName}>
                  <ul style={{ margin: 0, paddingLeft: "1.1rem" }}>
                    {g.lines.map((l) => (
                      <li key={l.listing_id}>
                        {l.quantity} x {l.item_name} ({formatVnd(l.line_total_vnd)})
                      </li>
                    ))}
                  </ul>
                  <p>
                    <strong>Subtotal {formatVnd(g.subtotal)}</strong>
                  </p>
                  {slots.length === 0 ? (
                    <p role="alert" className="field-error">
                      The pickup window for this store has ended. Remove its items from the cart.
                    </p>
                  ) : (
                    <fieldset className="sh-radios">
                      <legend>
                        Pickup time today, by {formatTime(g.pickupEnd)}
                      </legend>
                      {slots.map((s) => (
                        <label key={s}>
                          <input
                            type="radio"
                            name={`pickup-${g.storeId}`}
                            value={s}
                            checked={pickup[g.storeId] === s}
                            onChange={() => setPickup((p) => ({ ...p, [g.storeId]: s }))}
                          />
                          {formatTime(s)}
                        </label>
                      ))}
                    </fieldset>
                  )}
                </Card>
              );
            })}

            <Card title="How do you want it?">
              <fieldset className="sh-radios" style={{ marginTop: 0 }}>
                <legend className="sr-only">Pickup or delivery</legend>
                <label>
                  <input type="radio" name="method" checked readOnly /> Pickup in store
                </label>
                <label>
                  <input type="radio" name="method" disabled /> Delivery: coming soon
                </label>
              </fieldset>
            </Card>
          </div>
          <div className="sh-total">
            <span>Total</span>
            <span>{formatVnd(total)}</span>
          </div>
          <div className="sh-actions">
            <Button disabled={noSlot} onClick={() => setStep("payment")}>
              Continue to payment
            </Button>
            <Button variant="secondary" href="/shop/cart">
              Back to cart
            </Button>
          </div>
        </>
      )}

      {cart && lines.length > 0 && step === "payment" && (
        <>
          <div className="sh-demo-pay">
            <h2>Demo payment. No money is charged.</h2>
            <p>
              This is a prototype of a mobile wallet step. It does not collect any card, phone or wallet details, and it
              never contacts a payment provider.
            </p>
            <div className="sh-momo">
              <span className="sh-momo-mark" aria-hidden="true">
                E
              </span>
              <div>
                <strong>Mock e-wallet (demo)</strong>
                <div className="muted">Pay {formatVnd(total)} in the demo</div>
              </div>
            </div>
          </div>
          <div className="sh-stack" style={{ marginTop: "1rem" }}>
            {groups.map((g) => (
              <p key={g.storeId} style={{ margin: 0 }}>
                {g.storeName}: pickup at <strong>{pickup[g.storeId] ? formatTime(pickup[g.storeId]) : "-"}</strong>,{" "}
                {formatVnd(g.subtotal)}
              </p>
            ))}
          </div>
          <div className="sh-actions">
            <Button disabled={busy} onClick={pay}>
              {busy ? "Placing demo order..." : `Confirm demo payment of ${formatVnd(total)}`}
            </Button>
            <Button variant="secondary" disabled={busy} onClick={() => setStep("pickup")}>
              Back
            </Button>
          </div>
        </>
      )}

      {step === "done" && (
        <>
          <div className="sh-notice" role="status">
            <p>Order placed. {note || "Demo payment. No money was charged."}</p>
          </div>
          <div className="sh-stack">
            {orders.map((o) => (
              <section key={o.id} className="sh-order" aria-label={`Order from ${o.store.name}`}>
                <h2 style={{ fontSize: "1.1rem", margin: 0 }}>{o.store.name}</h2>
                <p style={{ margin: 0 }}>
                  Pickup {formatDate(o.pickup_start)}, <strong>{formatTime(o.pickup_start)}</strong> (window{" "}
                  {formatWindow(o.pickup_start, o.pickup_end)})
                </p>
                <PickupCode code={o.pickup_code} />
                <OrderItems order={o} />
                <strong>{formatVnd(o.total_vnd)}</strong>
              </section>
            ))}
          </div>
          <p className="muted">Show the code at the counter. Demo data only.</p>
          <div className="sh-actions">
            <Button href="/shop/orders">View my orders</Button>
            <Button variant="secondary" href="/shop/browse">
              Keep browsing
            </Button>
          </div>
        </>
      )}
    </>
  );
}
