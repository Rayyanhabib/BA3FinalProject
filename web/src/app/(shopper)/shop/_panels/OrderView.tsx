"use client";

import { useCallback, useEffect, useState } from "react";
import { Button, Card, Drawer, ErrorMessage, PageHeader, Skeleton, StatusChip, useToast } from "@/components/ui";
import { errorMessage } from "@/lib/api";
import { formatDate, formatMoney, formatWindow } from "@/lib/format";
import type { ShopOrder } from "@/lib/types";
import { OrderTimeline, PickupCode, Thumb } from "../cart/_components/parts";
import { CART_CHANGED, cancelOrder, loadOrder } from "../cart/_shared";
import { ReviewForm } from "../review/_ReviewForm";
import { useOpenPanel } from "./open";
import p from "./panels.module.css";
import s from "../cart/shop.module.css";

/** One order: in a right-side panel or as a full page. */
export function OrderView({ id, mode, onClose }: { id: number; mode: "panel" | "page"; onClose?: () => void }) {
  const toast = useToast();
  const openPanel = useOpenPanel();
  const [order, setOrder] = useState<ShopOrder | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [reviewing, setReviewing] = useState(false);

  const load = useCallback(() => {
    setError(null);
    loadOrder(id).then(setOrder).catch((e) => setError(errorMessage(e)));
  }, [id]);
  useEffect(load, [load]);
  useEffect(() => {
    window.addEventListener(CART_CHANGED, load);
    return () => window.removeEventListener(CART_CHANGED, load);
  }, [load]);

  async function cancel() {
    setBusy(true);
    try {
      setOrder(await cancelOrder(id));
      setConfirming(false);
      toast.show("Order cancelled", { tone: "success" });
    } catch (e) {
      toast.show(errorMessage(e), { tone: "error" });
    } finally {
      setBusy(false);
    }
  }

  const body = (
    <div className={p.order}>
      {error && <ErrorMessage message={error} onRetry={load} />}
      {!order && !error && <Skeleton height={160} radius={22} />}
      {order && (
        <>
          <div className={p.statusLine}>
            {order.status !== "reserved" && <StatusChip status={order.status} />}
            <span className="muted">
              {formatDate(order.pickup_start)}, {formatWindow(order.pickup_start, order.pickup_end)}
            </span>
          </div>
          <p className={p.line} style={{ margin: 0 }}>
            <button type="button" className={p.linkBtn} onClick={() => openPanel("store", order.store.id)}>
              {order.store.name}
            </button>
          </p>

          {order.status === "reserved" ? (
            <div style={{ maxWidth: 360 }}>
              <PickupCode code={order.pickup_code} label="Show this code at the counter" />
            </div>
          ) : (
            <p className="muted" style={{ margin: 0 }}>
              Pickup code <span className={s.codePill}>{order.pickup_code}</span>
            </p>
          )}

          <Card title="Status">
            <OrderTimeline status={order.status} />
          </Card>

          <Card title="Your order">
            <ul className={s.list}>
              {order.lines.map((l, i) => (
                <li key={i} className={p.row}>
                  <Thumb name={l.item_name} seed={order.store.id + i} />
                  <span style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>
                    {l.quantity} x {l.item_name}
                  </span>
                  <strong>{formatMoney(l.quantity * l.unit_price_vnd)}</strong>
                </li>
              ))}
            </ul>
            <div className={s.summaryTotal}>
              <span>Total</span>
              <span>{formatMoney(order.total_vnd)}</span>
            </div>
          </Card>

          {order.status === "picked_up" && order.can_review && (
            <div className={p.center}>
              <Button onClick={() => setReviewing(true)}>Leave a review</Button>
            </div>
          )}
          {order.status === "picked_up" && order.reviewed && <p className="muted" style={{ margin: 0 }}>Thanks, you reviewed this order.</p>}

          {order.status === "reserved" &&
            (confirming ? (
              <div className={s.notice} role="alertdialog" aria-label="Confirm cancel" style={{ marginBottom: 0 }}>
                <p>Cancel this order? The items go back on sale.</p>
                <div className={s.actions}>
                  <Button variant="danger" disabled={busy} onClick={cancel}>
                    {busy ? "Cancelling..." : "Yes, cancel order"}
                  </Button>
                  <Button variant="secondary" onClick={() => setConfirming(false)}>
                    Keep order
                  </Button>
                </div>
              </div>
            ) : (
              <div className={p.center}>
                <Button variant="secondary" onClick={() => setConfirming(true)}>
                  Cancel order
                </Button>
              </div>
            ))}
        </>
      )}

      {reviewing && (
        <Drawer open onClose={() => setReviewing(false)} title="Leave a review">
          <ReviewForm
            orderId={id}
            onDone={() => {
              setReviewing(false);
              toast.show("Thanks for your review", { tone: "success" });
              load();
            }}
          />
        </Drawer>
      )}
    </div>
  );

  if (mode === "panel") {
    return (
      <Drawer open onClose={onClose ?? (() => undefined)} title={order ? `Order #${order.id}` : "Order"} width="480px">
        {body}
      </Drawer>
    );
  }
  return (
    <>
      <PageHeader title={order ? order.store.name : "Order"} subtitle={order ? `Order #${order.id}` : undefined} backHref="/shop/orders" />
      {body}
    </>
  );
}
