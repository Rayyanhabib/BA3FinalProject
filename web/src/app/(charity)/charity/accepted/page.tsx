"use client";

import { Suspense } from "react";
import { api } from "@/lib/api";
import { formatDate, formatTime } from "@/lib/format";
import { Button, EmptyState, ErrorMessage, Skeleton } from "@/components/ui";
import { CharityPage } from "../_components/CharityNav";
import { PickupPanel } from "../_components/PickupPanel";
import { PickupRow } from "../_components/PickupRow";
import { useLoad } from "../_components/useLoad";
import { useQueryId } from "../_components/useQueryId";
import styles from "../_components/charity.module.css";

function Accepted() {
  const { data, error, loading, reload, setData } = useLoad(() => api.charity.accepted());
  const [openId, setOpenId] = useQueryId("pickup");
  const open = data?.items.find((x) => x.id === openId) ?? null;

  return (
    <CharityPage
      title="Accepted"
      actions={
        <Button variant="secondary" size="sm" href="/charity/schedule">
          Week view
        </Button>
      }
    >
      {error ? (
        <div className={styles.narrow}>
          <ErrorMessage message={error} onRetry={reload} />
        </div>
      ) : loading ? (
        <div aria-busy="true" aria-label="Loading" className={styles.list}>
          <Skeleton height={104} radius="var(--r-card)" />
          <Skeleton height={104} radius="var(--r-card)" />
        </div>
      ) : !data?.items.length ? (
        <div className={styles.narrow}>
          <EmptyState title="Nothing to collect" action={<Button href="/charity">See requests</Button>}>
            Accepted offers wait here.
          </EmptyState>
        </div>
      ) : (
        <ul className={styles.list}>
          {data.items.map((d) => (
            <PickupRow
              key={d.id}
              d={d}
              when={d.pickup_at ? `${formatDate(d.pickup_at)}, ${formatTime(d.pickup_at)}` : "Time not set"}
              chip="Waiting"
              onOpen={() => setOpenId(d.id)}
            />
          ))}
        </ul>
      )}
      <PickupPanel
        donation={open}
        onClose={() => setOpenId(null)}
        onPickedUp={(id) => setData((d) => (d ? { ...d, items: d.items.filter((x) => x.id !== id), total: Math.max(0, d.total - 1) } : d))}
      />
    </CharityPage>
  );
}

export default function CharityAccepted() {
  return (
    <Suspense>
      <Accepted />
    </Suspense>
  );
}
