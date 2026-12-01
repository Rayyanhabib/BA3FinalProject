"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Button, Drawer, EmptyState, ErrorMessage, PageHeader, Skeleton, StatusChip, useToast } from "@/components/ui";
import { errorMessage } from "@/lib/api";
import { formatDate, formatMoney, formatWindow } from "@/lib/format";
import type { ShopOrder } from "@/lib/types";
import { Thumb, itemsSummary } from "../cart/_components/parts";
import { loadOrders, photoFor } from "../cart/_shared";
import { ReviewForm } from "../review/_ReviewForm";
import s from "../cart/shop.module.css";

function PastCard({ o, onReview }: { o: ShopOrder; onReview: (id: number) => void }) {
  const photo = photoFor(o.lines[0]?.item_name ?? o.store.name, o.store.id);
  return (
    <article className={s.pastCard}>
      <div className={s.pastPic}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo.src} alt="" loading="lazy" />
      </div>
      <h3 className={s.pastName}>
        <Link href={`/shop/orders/${o.id}`}>{o.store.name}</Link>
      </h3>
      <p className={s.pastLine}>{itemsSummary(o)}</p>
      <p className={s.pastLine}>
        {formatDate(o.pickup_start)} · <b>{formatMoney(o.total_vnd)}</b>
      </p>
      <div className={s.pastAction}>
        {o.status === "picked_up" && o.can_review ? (
          <Button size="sm" variant="secondary" onClick={() => onReview(o.id)}>
            Leave a review
          </Button>
        ) : (
          <StatusChip status={o.status} />
        )}
      </div>
    </article>
  );
}

function OrderCard({ o }: { o: ShopOrder }) {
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
            <span className={s.orderTotal}>{formatMoney(o.total_vnd)}</span>
            {o.status === "reserved" ? (
              <span>
                Code <span className={s.codeSmall}>{o.pickup_code}</span>
              </span>
            ) : null}
          </div>
        </div>
      </Link>
    </li>
  );
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<ShopOrder[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reviewing, setReviewing] = useState<number | null>(null);
  const toast = useToast();

  const load = useCallback(() => {
    setError(null);
    loadOrders().then(setOrders).catch((e) => setError(errorMessage(e)));
  }, []);
  useEffect(load, [load]);

  const upcoming = orders?.filter((o) => o.status === "reserved") ?? [];
  const past = orders?.filter((o) => o.status !== "reserved") ?? [];

  return (
    <>
      <PageHeader title="Orders" />

      {error && <ErrorMessage message={error} onRetry={load} />}

      {!orders && !error && (
        <div className={s.stackSm} role="status" aria-label="Loading your orders">
          {[0, 1, 2].map((i) => (
            <div key={i} className={s.order} style={{ cursor: "default" }}>
              <Skeleton width={72} height={72} radius={14} />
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
        <EmptyState title="No orders yet" action={<Button href="/shop/browse">Browse food</Button>}>
          Your pickups will show up here.
        </EmptyState>
      )}

      {orders && orders.length > 0 && (
        <>
          <h2 className={s.sectionTitle}>Upcoming</h2>
          {upcoming.length === 0 ? (
            <p className="muted">No upcoming pickups.</p>
          ) : (
            <ul className={s.list}>
              {upcoming.map((o) => (
                <OrderCard key={o.id} o={o} />
              ))}
            </ul>
          )}

          <h2 className={s.sectionTitle}>Past</h2>
          {past.length === 0 ? (
            <p className="muted">No past orders.</p>
          ) : (
            <div className={s.pastGrid}>
              {past.map((o) => (
                <PastCard key={o.id} o={o} onReview={setReviewing} />
              ))}
            </div>
          )}
        </>
      )}

      {reviewing !== null && (
        <Drawer open onClose={() => setReviewing(null)} title="Leave a review">
          <ReviewForm
            orderId={reviewing}
            onDone={() => {
              setReviewing(null);
              toast.show("Thanks for your review", { tone: "success" });
              load();
            }}
          />
        </Drawer>
      )}
    </>
  );
}
