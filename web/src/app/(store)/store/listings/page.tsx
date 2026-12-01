"use client";

import { useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { formatWindow } from "@/lib/format";
import { BottomSheet, Button, EmptyState, ErrorMessage, Price, Skeleton, Stepper, StatusChip, useToast } from "@/components/ui";
import { ItemPhoto } from "../_components/ItemPhoto";
import { photoFor } from "../_components/pickPhoto";
import { StorePage } from "../_components/StorePage";
import { useLoad } from "../_components/useLoad";
import styles from "../_components/store.module.css";
import type { StoreListing } from "@/lib/types";

function ListingCard({
  listing,
  onChange,
  onAskCancel,
}: {
  listing: StoreListing;
  onChange: (l: StoreListing) => void;
  onAskCancel: (l: StoreListing) => void;
}) {
  const toast = useToast();
  const [qty, setQty] = useState(listing.quantity);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const active = listing.status === "active";
  const minQty = Math.max(1, listing.reserved_units);

  async function save() {
    setBusy(true);
    setError(null);
    try {
      onChange(await api.store.updateListing(listing.id, { quantity: qty }));
      toast.show("Quantity saved");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className={styles.listing}>
      <div className={styles.thumb}>
        <ItemPhoto image={photoFor(listing.item_name, "other", listing.item_id)} />
      </div>
      <div className={styles.listingBody}>
        <p className={styles.listingTitle}>
          {listing.item_name} <StatusChip status={listing.status} />
        </p>
        <Price price={listing.price_vnd} regular={listing.regular_price_vnd} />
        <p className={styles.meta}>
          {listing.reserved_units} reserved · Pickup {formatWindow(listing.pickup_start, listing.pickup_end)}
          {listing.from_suggestion ? " · From a suggestion" : ""}
        </p>
      </div>
      {active && (
        <div className={styles.controls}>
          <Stepper value={qty} onChange={setQty} min={minQty} max={200} label="Quantity" disabled={busy} />
          {qty !== listing.quantity && (
            <Button size="sm" onClick={save} disabled={busy}>{busy ? "Saving…" : "Save quantity"}</Button>
          )}
          <span className={styles.grow} />
          <Button size="sm" variant="ghost" onClick={() => onAskCancel(listing)} disabled={busy}>Cancel listing</Button>
          {error && <p className="field-error" role="alert" style={{ flexBasis: "100%", margin: 0 }}>{error}</p>}
        </div>
      )}
    </li>
  );
}

type Filter = "active" | "all";

export default function MyListings() {
  const toast = useToast();
  const { data, error, loading, reload, setData } = useLoad(() => api.store.listings({}));
  const [filter, setFilter] = useState<Filter>("active");
  const [asking, setAsking] = useState<StoreListing | null>(null);
  const [busy, setBusy] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

  function replace(l: StoreListing) {
    setData((d) => (d ? { ...d, items: d.items.map((x) => (x.id === l.id ? l : x)) } : d));
  }

  async function confirmCancel() {
    if (!asking) return;
    setBusy(true);
    setCancelError(null);
    try {
      replace(await api.store.updateListing(asking.id, { status: "cancelled" }));
      toast.show("Listing cancelled");
      setAsking(null);
    } catch (e) {
      setCancelError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const items = (data?.items ?? []).filter((l) => filter === "all" || l.status === "active");

  return (
    <StorePage title="My listings" subtitle="Change the quantity or cancel a listing while it is active." actions={<Button href="/store/new" size="sm">New listing</Button>}>
      <div className={styles.filters} role="group" aria-label="Show">
        <button type="button" className={styles.filter} aria-pressed={filter === "active"} onClick={() => setFilter("active")}>Active</button>
        <button type="button" className={styles.filter} aria-pressed={filter === "all"} onClick={() => setFilter("all")}>All listings</button>
      </div>

      {error ? (
        <ErrorMessage message={error} onRetry={reload} />
      ) : loading ? (
        <div className={styles.cards}>
          <Skeleton height={140} radius={24} />
          <Skeleton height={140} radius={24} />
        </div>
      ) : !items.length ? (
        <EmptyState title={filter === "active" ? "No active listings" : "No listings yet"} action={<Button href="/store/new">List leftovers</Button>}>
          Create a listing and it will appear here.
        </EmptyState>
      ) : (
        <ul className={`${styles.cards} stagger`}>
          {items.map((l) => (
            <ListingCard key={`${l.id}-${l.quantity}-${l.status}`} listing={l} onChange={replace} onAskCancel={(x) => { setCancelError(null); setAsking(x); }} />
          ))}
        </ul>
      )}

      <BottomSheet open={!!asking} onClose={() => !busy && setAsking(null)} title="Cancel this listing?">
        {asking && (
          <>
            <p className={styles.sheetText}>
              {asking.item_name} will no longer be available to shoppers.
              {asking.reserved_units > 0 ? ` ${asking.reserved_units} units are already reserved, so check your orders first.` : ""}
            </p>
            {cancelError && <ErrorMessage message={cancelError} />}
            <div className={styles.sheetActions}>
              <Button variant="danger" onClick={confirmCancel} disabled={busy}>{busy ? "Cancelling…" : "Yes, cancel listing"}</Button>
              <Button variant="secondary" onClick={() => setAsking(null)} disabled={busy}>Keep it</Button>
            </div>
          </>
        )}
      </BottomSheet>
    </StorePage>
  );
}
