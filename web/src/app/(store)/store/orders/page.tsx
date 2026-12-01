"use client";

import { useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { formatVnd, formatWindow } from "@/lib/format";
import { Button, Card, EmptyState, ErrorMessage, StatusChip } from "@/components/ui";
import { StorePage } from "../_components/StoreNav";
import { useLoad } from "../_components/useLoad";
import styles from "../_components/store.module.css";
import type { StoreOrder } from "@/lib/types";

function Row({ order, onChange }: { order: StoreOrder; onChange: (o: StoreOrder) => void }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const id = `code-${order.id}`;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const value = code.trim().toUpperCase();
    if (value.length !== 6) {
      setError("The pickup code has 6 characters. Ask the shopper to show it again.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      onChange(await api.store.pickup(order.id, value));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className={styles.row}>
      <div className={styles.rowMain}>
        <p className={styles.rowTitle}>
          {order.shopper_name} <StatusChip status={order.status} />
        </p>
        <p className={styles.meta}>
          {order.lines.map((l) => `${l.quantity} × ${l.item_name}`).join(", ")} · {formatVnd(order.total_vnd)} (demo payment)
        </p>
        <p className={styles.meta}>Pickup {formatWindow(order.pickup_start, order.pickup_end)}</p>
        {error && <p className="field-error" role="alert">{error}</p>}
      </div>
      {order.status === "reserved" && (
        <form className={styles.inline} onSubmit={submit} noValidate>
          <div>
            <label htmlFor={id}>Pickup code</label>
            <input id={id} type="text" className={`${styles.small} ${styles.code}`} maxLength={6} autoCapitalize="characters" autoComplete="off" value={code} onChange={(e) => setCode(e.target.value)} />
          </div>
          <Button type="submit" disabled={busy}>{busy ? "Checking…" : "Mark picked up"}</Button>
        </form>
      )}
    </li>
  );
}

export default function StoreOrders() {
  const { data, error, loading, reload, setData } = useLoad(() => api.store.orders({}));

  function replace(o: StoreOrder) {
    setData((d) => (d ? { ...d, items: d.items.map((x) => (x.id === o.id ? o : x)) } : d));
  }

  return (
    <StorePage title="Orders" intro="Ask the shopper for their 6-character pickup code, type it in, and mark the order picked up. Demo data.">
      <Card>
        {error ? (
          <ErrorMessage message={error} onRetry={reload} />
        ) : loading ? (
          <p className="muted">Loading orders…</p>
        ) : !data?.items.length ? (
          <EmptyState title="No orders yet">When a shopper reserves one of your listings, the order shows here.</EmptyState>
        ) : (
          <ul className={styles.rows}>
            {data.items.map((o) => (
              <Row key={`${o.id}-${o.status}`} order={o} onChange={replace} />
            ))}
          </ul>
        )}
      </Card>
    </StorePage>
  );
}
