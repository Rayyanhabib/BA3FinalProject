"use client";

import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Button, ErrorMessage, StatusChip } from "@/components/ui";
import { errorMessage } from "@/lib/api";
import { formatDate, formatVnd, formatWindow } from "@/lib/format";
import type { ShopOrder } from "@/lib/types";
import { OrderItems, PickupCode, ShopStyles, cancelOrder, loadOrder } from "../../cart/_shared";

export default function OrderDetailPage() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const [order, setOrder] = useState<ShopOrder | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setError(null);
    loadOrder(id).then(setOrder).catch((e) => setError(errorMessage(e)));
  }, [id]);
  useEffect(load, [load]);

  async function cancel() {
    setBusy(true);
    try {
      setOrder(await cancelOrder(id));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <ShopStyles />
      <p>
        <Button variant="ghost" href="/shop/orders">
          Back to orders
        </Button>
      </p>
      {error && <ErrorMessage message={error} onRetry={load} />}
      {!order && !error && <p role="status">Loading...</p>}
      {order && (
        <section className="sh-order" aria-label="Order details">
          <div className="sh-order-head">
            <h1 style={{ margin: 0, fontSize: "1.4rem" }}>{order.store.name}</h1>
            <StatusChip status={order.status} />
          </div>
          <p style={{ margin: 0 }}>
            Pickup {formatDate(order.pickup_start)}, {formatWindow(order.pickup_start, order.pickup_end)}
          </p>
          {order.status === "reserved" && <PickupCode code={order.pickup_code} />}
          {order.status !== "reserved" && <p className="muted" style={{ margin: 0 }}>Code {order.pickup_code}</p>}
          <OrderItems order={order} />
          <strong>{formatVnd(order.total_vnd)}</strong>
          <p className="muted" style={{ margin: 0 }}>Demo payment. No money was charged.</p>
          <div className="sh-actions">
            {order.status === "reserved" && (
              <Button variant="secondary" disabled={busy} onClick={cancel}>
                {busy ? "Cancelling..." : "Cancel order"}
              </Button>
            )}
            {order.status === "picked_up" && order.can_review && (
              <Button href={`/shop/review/${order.id}`}>Leave a review</Button>
            )}
          </div>
        </section>
      )}
    </>
  );
}
