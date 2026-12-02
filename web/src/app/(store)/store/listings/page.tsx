"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { Button, EmptyState, ErrorMessage, Skeleton } from "@/components/ui";
import { ListingPanel } from "../_components/ListingPanel";
import { StoreListingCard } from "../_components/StoreListingCard";
import { StorePage } from "../_components/StorePage";
import { useLoad } from "../_components/useLoad";
import { useQueryParam } from "../_components/useQueryParam";
import styles from "../_components/store.module.css";
import type { StoreListing } from "@/lib/types";

type Filter = "active" | "all";

export default function MyListings() {
  const { data, error, loading, reload, setData } = useLoad(() => api.store.listings({}));
  const [filter, setFilter] = useState<Filter>("active");
  const panel = useQueryParam("listing");

  function replace(l: StoreListing) {
    setData((d) => (d ? { ...d, items: d.items.map((x) => (x.id === l.id ? l : x)) } : d));
  }

  const all = data?.items ?? [];
  const items = all.filter((l) => filter === "all" || l.status === "active" || l.status === "paused");
  const open = panel.value ? all.find((l) => String(l.id) === panel.value) : undefined;

  return (
    <StorePage title="My listings" actions={<Button href="/store/new" size="sm">New listing</Button>}>
      <div className={styles.filters} role="group" aria-label="Show">
        <button type="button" className={styles.filter} aria-pressed={filter === "active"} onClick={() => setFilter("active")}>Active</button>
        <button type="button" className={styles.filter} aria-pressed={filter === "all"} onClick={() => setFilter("all")}>All</button>
      </div>

      {error ? (
        <ErrorMessage message={error} onRetry={reload} />
      ) : loading ? (
        <div className={styles.grid}>
          <Skeleton height={300} radius={22} />
          <Skeleton height={300} radius={22} />
        </div>
      ) : !items.length ? (
        <EmptyState title={filter === "active" ? "No active listings" : "No listings yet"} />
      ) : (
        <div className={styles.grid}>
          {items.map((l) => (
            <StoreListingCard key={l.id} listing={l} onOpen={() => panel.open(l.id)} />
          ))}
        </div>
      )}

      {open && <ListingPanel key={open.id} listing={open} onClose={panel.close} onChange={replace} />}
    </StorePage>
  );
}
