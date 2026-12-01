"use client";

import { useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { formatWindow } from "@/lib/format";
import { Button, Card, EmptyState, ErrorMessage, Price, StatusChip } from "@/components/ui";
import { StorePage } from "../_components/StoreNav";
import { useLoad } from "../_components/useLoad";
import styles from "../_components/store.module.css";
import type { StoreListing } from "@/lib/types";

function Row({ listing, onChange }: { listing: StoreListing; onChange: (l: StoreListing) => void }) {
  const [qty, setQty] = useState(String(listing.quantity));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const active = listing.status === "active";
  const id = `qty-${listing.id}`;
  const minQty = Math.max(1, listing.reserved_units);

  async function run(action: () => Promise<StoreListing>) {
    setBusy(true);
    setError(null);
    try {
      onChange(await action());
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  function save() {
    const n = Number(qty);
    if (!Number.isInteger(n) || n < minQty || n > 200) {
      setError(`Quantity must be a whole number from ${minQty} to 200. Units already reserved stay reserved.`);
      return;
    }
    run(() => api.store.updateListing(listing.id, { quantity: n }));
  }

  return (
    <li className={styles.row}>
      <div className={styles.rowMain}>
        <p className={styles.rowTitle}>
          {listing.item_name} <StatusChip status={listing.status} />
        </p>
        <p className={styles.meta}>
          {listing.reserved_units} reserved · Pickup {formatWindow(listing.pickup_start, listing.pickup_end)}
          {listing.from_suggestion ? " · From a suggestion" : ""}
        </p>
        <Price price={listing.price_vnd} regular={listing.regular_price_vnd} />
        {error && <p className="field-error" role="alert">{error}</p>}
      </div>
      {active && (
        <div className={styles.actions}>
          <div>
            <label htmlFor={id}>Quantity</label>
            <input id={id} className={styles.small} type="number" inputMode="numeric" min={minQty} max={200} value={qty} onChange={(e) => setQty(e.target.value)} />
          </div>
          <Button variant="secondary" disabled={busy || Number(qty) === listing.quantity} onClick={save}>Save</Button>
          <Button variant="danger" disabled={busy} onClick={() => run(() => api.store.updateListing(listing.id, { status: "cancelled" }))}>
            Cancel listing
          </Button>
        </div>
      )}
    </li>
  );
}

export default function MyListings() {
  const { data, error, loading, reload, setData } = useLoad(() => api.store.listings({}));

  function replace(l: StoreListing) {
    setData((d) => (d ? { ...d, items: d.items.map((x) => (x.id === l.id ? l : x)) } : d));
  }

  return (
    <StorePage title="My listings" intro="Change the quantity or cancel a listing while it is active. Demo data.">
      <Card footer={<Button href="/store/new">New listing</Button>}>
        {error ? (
          <ErrorMessage message={error} onRetry={reload} />
        ) : loading ? (
          <p className="muted">Loading listings…</p>
        ) : !data?.items.length ? (
          <EmptyState title="No listings yet">Create your first listing and it will appear here.</EmptyState>
        ) : (
          <ul className={styles.rows}>
            {data.items.map((l) => (
              <Row key={`${l.id}-${l.quantity}-${l.status}`} listing={l} onChange={replace} />
            ))}
          </ul>
        )}
      </Card>
    </StorePage>
  );
}
