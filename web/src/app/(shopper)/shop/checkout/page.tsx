"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Button,
  Card,
  EmptyState,
  ErrorMessage,
  PageHeader,
  Skeleton,
  StepHeader,
  StickyActionBar,
  SuccessCheck,
} from "@/components/ui";
import { ApiError, errorMessage } from "@/lib/api";
import { formatDate, formatTime, formatVnd, formatWindow } from "@/lib/format";
import type { Cart, ShopOrder } from "@/lib/types";
import { PickupCode, Thumb } from "../cart/_components/parts";
import { groupByStore, loadCart, pickupSlots, placeOrders, removeLine } from "../cart/_shared";
import s from "../cart/shop.module.css";

type Step = "pickup" | "payment" | "done";
const STEPS = ["Cart", "Pickup", "Payment", "Done"];
const CURRENT: Record<Step, number> = { pickup: 1, payment: 2, done: 3 };

export default function CheckoutPage() {
  const [cart, setCart] = useState<Cart | null>(null);
  const [step, setStep] = useState<Step>("pickup");
  const [pickup, setPickup] = useState<Record<string, string>>({});
  const [orders, setOrders] = useState<ShopOrder[]>([]);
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
  const total = lines.reduce((sum, l) => sum + l.line_total_vnd, 0);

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
      setStep("done");
      window.scrollTo({ top: 0 });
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

  const ready = cart && lines.length > 0;

  return (
    <>
      {step !== "done" && (
        <PageHeader
          title={step === "pickup" ? "Pickup details" : "Payment"}
          subtitle={step === "pickup" ? "Choose when you will come by." : "Last step before your code."}
          backHref={step === "pickup" ? "/shop/cart" : undefined}
          back={step === "payment"}
        />
      )}
      <StepHeader steps={STEPS} current={CURRENT[step]} />

      {error && <ErrorMessage message={error} onRetry={cart ? undefined : load} />}

      {!cart && !error && (
        <div className={s.stack} role="status" aria-label="Loading checkout">
          <Skeleton height={180} radius={24} />
          <Skeleton height={120} radius={24} />
        </div>
      )}

      {problem && (
        <div className={s.notice} role="alert">
          <p>{problem.message}</p>
          <p>Nothing was charged and the rest of your cart is kept.</p>
          {problem.listingId != null && (
            <Button variant="secondary" size="sm" disabled={busy} onClick={continueWithout}>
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

      {ready && step === "pickup" && (
        <>
          {skipped.length > 0 && (
            <div className={s.notice} role="status">
              {skipped.map((l) => (
                <p key={l.listing_id}>
                  {l.item_name} from {l.store_name} is sold out or expired, so it is left out of this order.
                </p>
              ))}
            </div>
          )}
          <div className={`${s.stack} stagger`}>
            {groups.map((g) => {
              const slots = pickupSlots(g.pickupEnd);
              return (
                <Card key={g.storeId} as="article">
                  <div className={s.storeCard}>
                    <div className={s.storeHead}>
                      <Thumb name={g.lines[0].item_name} seed={g.storeId} />
                      <div>
                        <h2>{g.storeName}</h2>
                        <p>Pickup window ends at {formatTime(g.pickupEnd)}, {formatDate(g.pickupEnd)}</p>
                      </div>
                    </div>
                    <ul className={s.items}>
                      {g.lines.map((l) => (
                        <li key={l.listing_id}>
                          <span>
                            {l.quantity} x {l.item_name}
                          </span>
                          <span>{formatVnd(l.line_total_vnd)}</span>
                        </li>
                      ))}
                    </ul>
                    {slots.length === 0 ? (
                      <p role="alert" className="field-error">
                        The pickup window for this store has ended. Remove its items from the cart.
                      </p>
                    ) : (
                      <fieldset className={s.slots}>
                        <legend className={s.slotLegend}>Pick a time</legend>
                        {slots.map((t) => (
                          <label key={t} className={s.slot}>
                            <input
                              type="radio"
                              name={`pickup-${g.storeId}`}
                              value={t}
                              checked={pickup[g.storeId] === t}
                              onChange={() => setPickup((p) => ({ ...p, [g.storeId]: t }))}
                            />
                            <span>{formatTime(t)}</span>
                          </label>
                        ))}
                      </fieldset>
                    )}
                  </div>
                </Card>
              );
            })}

            <Card title="What to bring" tone="soft">
              <ul className={s.bring}>
                <li>
                  <b aria-hidden="true">1</b>
                  <span>Your pickup code. You get it on the next screens and in Orders.</span>
                </li>
                <li>
                  <b aria-hidden="true">2</b>
                  <span>A bag or box if you have one. Pickup in store only for now; delivery is coming later.</span>
                </li>
              </ul>
            </Card>
          </div>
          <div className="action-spacer" />
          <StickyActionBar price={<span className={s.lineTotal}>{formatVnd(total)}</span>} note="Total">
            <Button disabled={noSlot} onClick={() => setStep("payment")}>
              Continue to payment
            </Button>
          </StickyActionBar>
        </>
      )}

      {ready && step === "payment" && (
        <>
          <div className={`${s.wallet} enter`}>
            <span className={s.protoBadge}>Prototype</span>
            <h2>E-wallet payment, prototype</h2>
            <p>
              This is a prototype screen. No real payment happens, no money is charged, and we never ask for card, phone or
              wallet details.
            </p>
            <div className={s.walletRow}>
              <span className={s.walletMark} aria-hidden="true">
                E
              </span>
              <div>
                <strong>Sample e-wallet</strong>
                <div>Pay {formatVnd(total)} (pretend)</div>
              </div>
            </div>
          </div>

          <h2 className={s.sectionTitle}>Your pickup</h2>
          <div className={s.stackSm}>
            {groups.map((g) => (
              <Card key={g.storeId} as="div">
                <div className={s.row}>
                  <strong>{g.storeName}</strong>
                  <span>{formatVnd(g.subtotal)}</span>
                </div>
                <p className="muted" style={{ margin: "var(--sp-1) 0 0" }}>
                  Pickup at {pickup[g.storeId] ? formatTime(pickup[g.storeId]) : "-"}
                </p>
              </Card>
            ))}
          </div>
          <div className="action-spacer" />
          <StickyActionBar price={<span className={s.lineTotal}>{formatVnd(total)}</span>} note="Prototype, no real charge">
            <Button disabled={busy} onClick={pay}>
              {busy ? "Placing order..." : "Place order"}
            </Button>
          </StickyActionBar>
        </>
      )}

      {step === "done" && (
        <>
          <div className={s.success} role="status">
            <SuccessCheck size={80} />
            <h1>Order reserved</h1>
            <p>Show your code at the counter. No real payment was made; this is a prototype.</p>
          </div>
          <div className={`${s.stack} stagger`}>
            {orders.map((o) => (
              <Card key={o.id} as="article">
                <div className={s.storeCard}>
                  <div className={s.row}>
                    <strong>{o.store.name}</strong>
                    <span className={s.orderTotal}>{formatVnd(o.total_vnd)}</span>
                  </div>
                  <PickupCode code={o.pickup_code} />
                  <p style={{ margin: 0 }}>
                    Pickup {formatDate(o.pickup_start)} at <strong>{formatTime(o.pickup_start)}</strong> (window{" "}
                    {formatWindow(o.pickup_start, o.pickup_end)})
                  </p>
                  <Button block href={`/shop/orders/${o.id}`}>
                    View order
                  </Button>
                </div>
              </Card>
            ))}
          </div>
          <div className={s.center} style={{ marginTop: "var(--sp-5)" }}>
            <Button variant="ghost" href="/shop/browse">
              Keep browsing
            </Button>
          </div>
        </>
      )}
    </>
  );
}
