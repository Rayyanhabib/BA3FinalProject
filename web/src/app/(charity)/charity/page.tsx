"use client";

import { Suspense, useState } from "react";
import { api } from "@/lib/api";
import { formatDate, formatTime, formatWindow } from "@/lib/format";
import { altFor } from "@/lib/images";
import { EmptyState, ErrorMessage, ListingCard } from "@/components/ui";
import { CharityPage } from "./_components/CharityNav";
import { CardSkeleton } from "./_components/CardSkeleton";
import { OfferPanel } from "./_components/OfferPanel";
import { photoFor } from "./_components/photo";
import { dayKey, useLoad } from "./_components/useLoad";
import { useQueryId } from "./_components/useQueryId";
import styles from "./_components/charity.module.css";
import type { CharityRequest } from "@/lib/types";

/** Red heads-up when the pickup window closes within three hours of now. */
function urgency(r: CharityRequest): string | undefined {
  const left = new Date(r.offer_end).getTime() - Date.now();
  return left > 0 && left <= 3 * 3600000
    ? `Pickup ends ${formatTime(r.offer_end)}`
    : undefined;
}

function RequestCard({ r, onOpen }: { r: CharityRequest; onOpen: () => void }) {
  const photo = photoFor(r.item_name, r.id);
  const today = dayKey(r.offer_start) === dayKey(new Date().toISOString());
  const name = r.item_name;
  return (
    <ListingCard
      photo={photo.path}
      photoAlt={altFor(photo)}
      name={name}
      shop={r.store.name}
      warning={urgency(r)}
      meta={
        today
          ? formatWindow(r.offer_start, r.offer_end)
          : `${formatDate(r.offer_start)}, ${formatTime(r.offer_start)}`
      }
      price={`Qty ${r.quantity}`}
      discountLabel="FREE"
      onOpen={onOpen}
      onAdd={onOpen}
      addLabel={`Accept ${r.quantity} × ${name}`}
    />
  );
}

function Requests() {
  const { data, error, loading, reload, setData } = useLoad(() => api.charity.requests({}));
  const [openId, setOpenId] = useQueryId("offer");

  function remove(id: number) {
    setData((d) => (d ? { ...d, items: d.items.filter((x) => x.id !== id), total: Math.max(0, d.total - 1) } : d));
  }

  const open = data?.items.find((x) => x.id === openId) ?? null;

  return (
    <CharityPage title="Requests">
      {error ? (
        <div className={styles.narrow}>
          <ErrorMessage message={error} onRetry={reload} />
        </div>
      ) : loading ? (
        <CardSkeleton />
      ) : !data?.items.length ? (
        <div className={styles.narrow}>
          <EmptyState title="No offers right now">Stores post free food here. Check back soon.</EmptyState>
        </div>
      ) : (
        <ul className={`listing-grid ${styles.grid}`}>
          {data.items.map((r) => (
            <li key={r.id} className={styles.gridItem}>
              <RequestCard r={r} onOpen={() => setOpenId(r.id)} />
            </li>
          ))}
        </ul>
      )}
      <OfferPanel
        request={open}
        openId={openId}
        onClose={() => setOpenId(null)}
        onAccepted={remove}
        onDeclined={remove}
      />
    </CharityPage>
  );
}

export default function CharityRequests() {
  return (
    <Suspense>
      <Requests />
    </Suspense>
  );
}
