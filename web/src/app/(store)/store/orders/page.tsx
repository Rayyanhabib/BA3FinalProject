"use client";

import { useRef, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { formatMoney, formatWindow } from "@/lib/format";
import { Button, Card, Drawer, EmptyState, ErrorMessage, Skeleton, StatusChip, SuccessCheck, useToast } from "@/components/ui";
import { StorePage } from "../_components/StorePage";
import { useLoad } from "../_components/useLoad";
import { useQueryParam } from "../_components/useQueryParam";
import styles from "../_components/store.module.css";
import type { StoreOrder } from "@/lib/types";

function summary(o: StoreOrder): string {
  return o.lines.map((l) => `${l.quantity} × ${l.item_name}`).join(", ");
}

/** The pickup-code field and button. Used on the page and inside the order panel. */
function CodeForm({
  waiting,
  onPickedUp,
  fixedOrder,
  autoFocus,
}: {
  waiting: StoreOrder[];
  onPickedUp: (o: StoreOrder) => void;
  /** When set, the code must match this order (order panel). */
  fixedOrder?: StoreOrder;
  autoFocus?: boolean;
}) {
  const toast = useToast();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [picked, setPicked] = useState<StoreOrder | null>(null);
  const input = useRef<HTMLInputElement>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const value = code.trim().toUpperCase();
    setPicked(null);
    if (value.length !== 6) {
      setCodeError("The pickup code has 6 characters.");
      return;
    }
    const order = fixedOrder
      ? fixedOrder.pickup_code.toUpperCase() === value ? fixedOrder : undefined
      : waiting.find((o) => o.pickup_code.toUpperCase() === value);
    if (!order) {
      setCodeError(fixedOrder ? "That code does not match this order." : "That code does not match a waiting order.");
      return;
    }
    setBusy(true);
    setCodeError(null);
    try {
      const updated = await api.store.pickup(order.id, value);
      const done = { ...order, ...updated, id: order.id, status: "picked_up" as const };
      onPickedUp(done);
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

  if (picked) {
    return (
      <div className={styles.success} role="status">
        <SuccessCheck size={72} />
        <h2>Picked up</h2>
        <p className="muted">{picked.shopper_name} · {summary(picked)}</p>
        {!fixedOrder && <Button variant="secondary" onClick={() => setPicked(null)}>Next code</Button>}
      </div>
    );
  }
  return (
    <form className={styles.codeCard} onSubmit={submit} noValidate>
      <label htmlFor={`pickup-code-${fixedOrder?.id ?? "any"}`} className={styles.codeLabel}>Pickup code</label>
      <input
        id={`pickup-code-${fixedOrder?.id ?? "any"}`}
        ref={input}
        type="text"
        className={styles.codeInput}
        maxLength={6}
        placeholder="______"
        autoCapitalize="characters"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        autoFocus={autoFocus}
        value={code}
        onChange={(e) => { setCode(e.target.value.replace(/[^a-zA-Z0-9]/g, "")); setCodeError(null); }}
        aria-invalid={!!codeError}
        aria-describedby={codeError ? "code-error" : undefined}
      />
      {codeError && <p id="code-error" className="field-error" role="alert">{codeError}</p>}
      <Button type="submit" disabled={busy || code.length !== 6}>{busy ? "Checking…" : "Mark picked up"}</Button>
    </form>
  );
}

function OrderPanel({ order, waiting, onClose, onPickedUp }: { order: StoreOrder; waiting: StoreOrder[]; onClose: () => void; onPickedUp: (o: StoreOrder) => void }) {
  return (
    <Drawer open onClose={onClose} title={order.shopper_name} width="480px">
      <div className={styles.panel} data-role="store">
        <div className={styles.panelTop}>
          <strong>{formatMoney(order.total_vnd)}</strong>
          {order.status !== "reserved" && <StatusChip status={order.status} />}
        </div>
        <p style={{ margin: 0 }}>Pickup code<br /><span className={`${styles.code} ${styles.codeBig}`}><span className={styles.codeText}>{order.pickup_code}</span></span></p>
        <ul className={styles.includeList}>
          {order.lines.map((l, i) => (
            <li key={`${l.item_name}-${i}`}>
              <span>{l.quantity} × {l.item_name}</span>
              <span>{formatMoney(l.unit_price_vnd * l.quantity)}</span>
            </li>
          ))}
        </ul>
        <dl className={styles.facts}>
          <div><dt>Pickup</dt><dd>{formatWindow(order.pickup_start, order.pickup_end)}</dd></div>
        </dl>
        {order.status === "reserved" && <CodeForm waiting={waiting} fixedOrder={order} onPickedUp={onPickedUp} />}
      </div>
    </Drawer>
  );
}

function OrderRow({ o, onOpen, withTotal }: { o: StoreOrder; onOpen: () => void; withTotal?: boolean }) {
  return (
    <li
      className={styles.row}
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen();
        }
      }}
    >
      <div className={styles.rowMain}>
        <p className={styles.rowName}>{o.shopper_name}</p>
        <p className={styles.meta}>{summary(o)}{withTotal ? ` · ${formatMoney(o.total_vnd)}` : ""}</p>
        {o.status === "reserved" && <p className={styles.meta}>Pickup {formatWindow(o.pickup_start, o.pickup_end)}</p>}
        <span className={styles.code}><span className={styles.codeText}>{o.pickup_code}</span></span>
      </div>
      {o.status !== "reserved" && <StatusChip status={o.status} />}
    </li>
  );
}

export default function StoreOrders() {
  const { data, error, loading, reload, setData } = useLoad(() => api.store.orders({}));
  const panel = useQueryParam("order");

  const all = data?.items ?? [];
  const waiting = all.filter((o) => o.status === "reserved");
  const earlier = all.filter((o) => o.status !== "reserved");
  const open = panel.value ? all.find((o) => String(o.id) === panel.value) : undefined;

  function picked(done: StoreOrder) {
    setData((d) => (d ? { ...d, items: d.items.map((x) => (x.id === done.id ? done : x)) } : d));
  }

  return (
    <StorePage title="Orders">
      <div className={styles.twoCol}>
        <Card as="section">
          <CodeForm waiting={waiting} onPickedUp={picked} />
        </Card>

        <div className={styles.listCol}>
          <div className={styles.sectionHead}>
            <h2>Waiting for pickup{!loading && !error ? ` (${waiting.length})` : ""}</h2>
          </div>
          {error ? (
            <ErrorMessage message={error} onRetry={reload} />
          ) : loading ? (
            <Skeleton height={72} radius={22} />
          ) : !waiting.length ? (
            <EmptyState title="Nothing waiting" />
          ) : (
            <ul className={styles.rows}>
              {waiting.map((o) => (
                <OrderRow key={o.id} o={o} withTotal onOpen={() => panel.open(o.id)} />
              ))}
            </ul>
          )}

          {earlier.length > 0 && (
            <>
              <div className={styles.sectionHead}>
                <h2>Earlier orders</h2>
              </div>
              <ul className={styles.rows}>
                {earlier.map((o) => (
                  <OrderRow key={o.id} o={o} withTotal onOpen={() => panel.open(o.id)} />
                ))}
              </ul>
            </>
          )}
        </div>
      </div>

      {open && <OrderPanel key={open.id} order={open} waiting={waiting} onClose={panel.close} onPickedUp={picked} />}
    </StorePage>
  );
}
