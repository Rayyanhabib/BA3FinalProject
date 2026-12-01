"use client";

import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Button, Card, ErrorMessage, PageHeader, Skeleton, StatusChip, useToast } from "@/components/ui";
import { errorMessage } from "@/lib/api";
import { formatDate, formatVnd, formatWindow } from "@/lib/format";
import type { ShopOrder } from "@/lib/types";
import { OrderTimeline, PickupCode, Thumb } from "../../cart/_components/parts";
import { cancelOrder, loadOrder } from "../../cart/_shared";
import s from "../../cart/shop.module.css";

export default function OrderDetailPage() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const toast = useToast();
  const [order, setOrder] = useState<ShopOrder | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const load = useCallback(() => {
    setError(null);
    loadOrder(id).then(setOrder).catch((e) => setError(errorMessage(e)));
  }, [id]);
  useEffect(load, [load]);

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

  return (
    <>
      <PageHeader title={order ? order.store.name : "Order"} subtitle={order ? `Order #${order.id}` : undefined} backHref="/shop/orders" />
      {error && <ErrorMessage message={error} onRetry={load} />}
      {!order && !error && (
        <div className={s.stack} role="status" aria-label="Loading your order">
          <Skeleton height={160} radius={32} />
          <Skeleton height={96} radius={24} />
        </div>
      )}
      {order && (
        <div className={`${s.stack} stagger`}>
          <div className={s.row}>
            <StatusChip status={order.status} />
            <span className="muted">
              {formatDate(order.pickup_start)}, {formatWindow(order.pickup_start, order.pickup_end)}
            </span>
          </div>

          {order.status === "reserved" ? (
            <PickupCode code={order.pickup_code} label="Show this code at the counter" />
          ) : (
            <p className="muted" style={{ margin: 0 }}>
              Pickup code <span className={s.codeSmall}>{order.pickup_code}</span>
            </p>
          )}

          <Card title="Where it is">
            <OrderTimeline status={order.status} />
          </Card>

          <Card title="Your order">
            <ul className={s.list}>
              {order.lines.map((l, i) => (
                <li key={i} className={s.row} style={{ flexWrap: "nowrap", alignItems: "center" }}>
                  <Thumb name={l.item_name} seed={order.store.id + i} />
                  <span style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>
                    {l.quantity} x {l.item_name}
                  </span>
                  <strong>{formatVnd(l.quantity * l.unit_price_vnd)}</strong>
                </li>
              ))}
            </ul>
            <div className={s.summaryTotal}>
              <span>Total</span>
              <span>{formatVnd(order.total_vnd)}</span>
            </div>
            <p className="muted" style={{ marginBottom: 0 }}>Prototype payment. No real money was charged.</p>
          </Card>

          {order.status === "picked_up" && order.can_review && (
            <Button block href={`/shop/review/${order.id}`}>
              Leave a review
            </Button>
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
              <Button variant="secondary" block onClick={() => setConfirming(true)}>
                Cancel order
              </Button>
            ))}
        </div>
      )}
    </>
  );
}
