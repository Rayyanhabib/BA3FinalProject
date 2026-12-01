"use client";

import { useRef, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { formatVnd, formatWindow } from "@/lib/format";
import { Button, Card, EmptyState, ErrorMessage, Skeleton, StatusChip, SuccessCheck, useToast } from "@/components/ui";
import { StorePage } from "../_components/StorePage";
import { useLoad } from "../_components/useLoad";
import styles from "../_components/store.module.css";
import type { StoreOrder } from "@/lib/types";

function summary(o: StoreOrder): string {
  return o.lines.map((l) => `${l.quantity} × ${l.item_name}`).join(", ");
}

export default function StoreOrders() {
  const toast = useToast();
  const { data, error, loading, reload, setData } = useLoad(() => api.store.orders({}));
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [picked, setPicked] = useState<StoreOrder | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const all = data?.items ?? [];
  const waiting = all.filter((o) => o.status === "reserved");
  const earlier = all.filter((o) => o.status !== "reserved");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const value = code.trim().toUpperCase();
    setPicked(null);
    if (value.length !== 6) {
      setCodeError("The pickup code has 6 characters. Ask the shopper to show it again.");
      return;
    }
    const order = waiting.find((o) => o.pickup_code.toUpperCase() === value);
    if (!order) {
      setCodeError("That code does not match a waiting order. Check the 6 characters with the shopper.");
      return;
    }
    setBusy(true);
    setCodeError(null);
    try {
      const updated = await api.store.pickup(order.id, value);
      const done = { ...updated, status: "picked_up" as const };
      setData((d) => (d ? { ...d, items: d.items.map((x) => (x.id === done.id ? done : x)) } : d));
      setPicked(done);
      setCode("");
      toast.show("Marked as picked up");
    } catch (err) {
      setCodeError(errorMessage(err));
    } finally {
      setBusy(false);
      input.current?.focus();
    }
  }

  return (
    <StorePage title="Orders" subtitle="Ask the shopper for their 6-character code, type it in, and hand over the food.">
      <Card as="section">
        <form className={styles.codeCard} onSubmit={submit} noValidate>
          {picked ? (
            <div className={styles.success} role="status">
              <SuccessCheck size={88} />
              <h2>Picked up</h2>
              <p className="muted">{picked.shopper_name} · {summary(picked)}</p>
              <Button variant="secondary" onClick={() => { setPicked(null); input.current?.focus(); }}>Enter another code</Button>
            </div>
          ) : (
            <>
              <label htmlFor="pickup-code" className={styles.codeLabel}>Pickup code</label>
              <input
                id="pickup-code"
                ref={input}
                type="text"
                className={styles.codeInput}
                maxLength={6}
                placeholder="______"
                autoCapitalize="characters"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                value={code}
                onChange={(e) => { setCode(e.target.value.replace(/[^a-zA-Z0-9]/g, "")); setCodeError(null); }}
                aria-invalid={!!codeError}
                aria-describedby={codeError ? "code-error" : undefined}
              />
              {codeError && <p id="code-error" className="field-error" role="alert">{codeError}</p>}
              <Button type="submit" block disabled={busy || code.length !== 6}>{busy ? "Checking…" : "Mark picked up"}</Button>
            </>
          )}
        </form>
      </Card>

      <div className={styles.sectionHead}>
        <h2>Waiting for pickup{!loading && !error ? ` (${waiting.length})` : ""}</h2>
      </div>
      {error ? (
        <ErrorMessage message={error} onRetry={reload} />
      ) : loading ? (
        <Skeleton height={72} radius={16} />
      ) : !waiting.length ? (
        <EmptyState title="Nothing waiting">When a shopper reserves one of your listings, the order shows here.</EmptyState>
      ) : (
        <div className="stagger" style={{ display: "grid", gap: "var(--sp-2)" }}>
          {waiting.map((o) => (
            <div key={o.id} className={styles.pickup}>
              <div className={styles.pickupMain}>
                <p className={styles.pickupName}>{o.shopper_name}</p>
                <p className={styles.meta}>{summary(o)} · {formatVnd(o.total_vnd)} (prototype payment)</p>
                <p className={styles.meta}>Pickup {formatWindow(o.pickup_start, o.pickup_end)}</p>
              </div>
              <StatusChip status={o.status} />
            </div>
          ))}
        </div>
      )}

      {earlier.length > 0 && (
        <>
          <div className={styles.sectionHead}>
            <h2>Earlier orders</h2>
          </div>
          <div className="stagger" style={{ display: "grid", gap: "var(--sp-2)" }}>
            {earlier.map((o) => (
              <div key={o.id} className={styles.pickup}>
                <div className={styles.pickupMain}>
                  <p className={styles.pickupName}>{o.shopper_name}</p>
                  <p className={styles.meta}>{summary(o)} · {formatVnd(o.total_vnd)}</p>
                </div>
                <StatusChip status={o.status} />
              </div>
            ))}
          </div>
        </>
      )}
    </StorePage>
  );
}
