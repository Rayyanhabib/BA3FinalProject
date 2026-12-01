"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Button, EmptyState, ErrorMessage, PageHeader, Skeleton, StatusChip } from "@/components/ui";
import { errorMessage } from "@/lib/api";
import { formatDate, formatVnd, formatWindow } from "@/lib/format";
import type { ShopOrder } from "@/lib/types";
import { Thumb, itemsSummary } from "../cart/_components/parts";
import { loadOrders } from "../cart/_shared";
import s from "../cart/shop.module.css";

function OrderCard({ o, past }: { o: ShopOrder; past?: boolean }) {
  return (
    <li>
      <Link href={`/shop/orders/${o.id}`} className={s.order} aria-label={`Order from ${o.store.name}`}>
        <Thumb name={o.lines[0]?.item_name ?? o.store.name} seed={o.store.id} />
        <div className={s.orderBody}>
          <div className={s.row} style={{ alignItems: "flex-start" }}>
            <h3 className={s.orderTitle}>{o.store.name}</h3>
            <StatusChip status={o.status} />
          </div>
          <p className={s.orderMeta}>{itemsSummary(o)}</p>
          <p className={s.orderMeta}>
            {formatDate(o.pickup_start)}, {formatWindow(o.pickup_start, o.pickup_end)}
          </p>
          <div className={s.orderFoot}>
            <span className={s.orderTotal}>{formatVnd(o.total_vnd)}</span>
            {o.status === "reserved" ? (
              <span>
                Code <span className={s.codeSmall}>{o.pickup_code}</span>
              </span>
            ) : (
              past && o.status === "picked_up" && o.can_review && <span className="chip chip-info">Leave a review</span>
            )}
          </div>
        </div>
      </Link>
    </li>
  );
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<ShopOrder[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    loadOrders().then(setOrders).catch((e) => setError(errorMessage(e)));
  }, []);
  useEffect(load, [load]);

  const upcoming = orders?.filter((o) => o.status === "reserved") ?? [];
  const past = orders?.filter((o) => o.status !== "reserved") ?? [];

  return (
    <>
      <PageHeader title="Your orders" subtitle="Tap an order to see its pickup code." />

      {error && <ErrorMessage message={error} onRetry={load} />}

      {!orders && !error && (
        <div className={s.stackSm} role="status" aria-label="Loading your orders">
          {[0, 1, 2].map((i) => (
            <div key={i} className={s.order} style={{ cursor: "default" }}>
              <Skeleton width={80} height={80} radius={16} />
              <div className={s.orderBody}>
                <Skeleton width="60%" height={18} />
                <Skeleton width="90%" height={14} />
                <Skeleton width="40%" height={14} />
              </div>
            </div>
          ))}
        </div>
      )}

      {orders && orders.length === 0 && (
        <EmptyState title="No orders yet" action={<Button href="/shop/browse">Browse offers</Button>}>
          Your upcoming and past orders will show here.
        </EmptyState>
      )}

      {orders && orders.length > 0 && (
        <>
          <h2 className={s.sectionTitle}>Upcoming</h2>
          {upcoming.length === 0 ? (
            <p className="muted">No upcoming pickups. Find something fresh in Browse.</p>
          ) : (
            <ul className={`${s.list} stagger`}>
              {upcoming.map((o) => (
                <OrderCard key={o.id} o={o} />
              ))}
            </ul>
          )}

          <h2 className={s.sectionTitle}>Past</h2>
          {past.length === 0 ? (
            <p className="muted">No past orders.</p>
          ) : (
            <ul className={`${s.list} stagger`}>
              {past.map((o) => (
                <OrderCard key={o.id} o={o} past />
              ))}
            </ul>
          )}
        </>
      )}
    </>
  );
}
