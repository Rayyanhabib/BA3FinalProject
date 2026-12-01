"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Button, EmptyState, ErrorMessage, StatusChip } from "@/components/ui";
import { errorMessage } from "@/lib/api";
import { formatDate, formatVnd, formatWindow } from "@/lib/format";
import type { ShopOrder } from "@/lib/types";
import { OrderItems, PickupCode, ShopStyles, cancelOrder, loadOrders } from "../cart/_shared";

export default function OrdersPage() {
  const [orders, setOrders] = useState<ShopOrder[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [confirmId, setConfirmId] = useState<number | null>(null);

  const load = useCallback(() => {
    setError(null);
    loadOrders().then(setOrders).catch((e) => setError(errorMessage(e)));
  }, []);
  useEffect(load, [load]);

  async function cancel(id: number) {
    setBusyId(id);
    setError(null);
    try {
      const updated = await cancelOrder(id);
      setOrders((list) => list?.map((o) => (o.id === id ? { ...o, ...updated } : o)) ?? null);
      setConfirmId(null);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusyId(null);
    }
  }

  const upcoming = orders?.filter((o) => o.status === "reserved") ?? [];
  const past = orders?.filter((o) => o.status !== "reserved") ?? [];

  return (
    <>
      <ShopStyles />
      <h1>Your orders</h1>
      <p className="muted">Demo data. Payment is a demo label and no money moves.</p>

      {error && <ErrorMessage message={error} onRetry={orders ? undefined : load} />}
      {!orders && !error && <p role="status">Loading your orders...</p>}

      {orders && orders.length === 0 && (
        <EmptyState title="No orders yet" action={<Button href="/shop/browse">Browse offers</Button>}>
          Your upcoming and past orders will show here.
        </EmptyState>
      )}

      {orders && orders.length > 0 && (
        <>
          <h2>Upcoming</h2>
          {upcoming.length === 0 && <p className="muted">No upcoming pickups.</p>}
          <div className="sh-stack">
            {upcoming.map((o) => (
              <article key={o.id} className="sh-order" aria-label={`Order from ${o.store.name}`}>
                <div className="sh-order-head">
                  <h3>
                    <Link href={`/shop/orders/${o.id}`}>{o.store.name}</Link>
                  </h3>
                  <StatusChip status={o.status} />
                </div>
                <p style={{ margin: 0 }}>
                  Pickup {formatDate(o.pickup_start)}, {formatWindow(o.pickup_start, o.pickup_end)}
                </p>
                <PickupCode code={o.pickup_code} />
                <OrderItems order={o} />
                <strong>{formatVnd(o.total_vnd)}</strong>
                {confirmId === o.id ? (
                  <div className="sh-notice" role="alertdialog" aria-label="Confirm cancel">
                    <p>Cancel this order? The items go back on sale.</p>
                    <div className="sh-actions">
                      <Button variant="danger" disabled={busyId === o.id} onClick={() => cancel(o.id)}>
                        {busyId === o.id ? "Cancelling..." : "Yes, cancel order"}
                      </Button>
                      <Button variant="secondary" onClick={() => setConfirmId(null)}>
                        Keep order
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="sh-actions">
                    <Button variant="secondary" onClick={() => setConfirmId(o.id)}>
                      Cancel order
                    </Button>
                  </div>
                )}
              </article>
            ))}
          </div>

          <h2>Past</h2>
          {past.length === 0 && <p className="muted">No past orders.</p>}
          <div className="sh-stack">
            {past.map((o) => (
              <article key={o.id} className="sh-order" aria-label={`Past order from ${o.store.name}`}>
                <div className="sh-order-head">
                  <h3>
                    <Link href={`/shop/orders/${o.id}`}>{o.store.name}</Link>
                  </h3>
                  <StatusChip status={o.status} />
                </div>
                <p style={{ margin: 0 }} className="muted">
                  {formatDate(o.pickup_start)}, {formatWindow(o.pickup_start, o.pickup_end)}. Code {o.pickup_code}
                </p>
                <OrderItems order={o} />
                <strong>{formatVnd(o.total_vnd)}</strong>
                {o.status === "picked_up" && o.can_review && (
                  <div className="sh-actions">
                    <Button href={`/shop/review/${o.id}`}>Leave a review</Button>
                  </div>
                )}
                {o.status === "picked_up" && o.reviewed && <p className="muted" style={{ margin: 0 }}>Thanks, you reviewed this order.</p>}
              </article>
            ))}
          </div>
        </>
      )}
    </>
  );
}
