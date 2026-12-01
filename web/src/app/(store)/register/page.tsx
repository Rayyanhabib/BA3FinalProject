"use client";

import { useState } from "react";
import { api, errorMessage, USE_SAMPLES } from "@/lib/api";
import { formatTime, formatVnd } from "@/lib/format";
import { Button, Card, EmptyState, ErrorMessage, Skeleton, Stepper, StickyActionBar, useToast } from "@/components/ui";
import { ItemPhoto } from "../store/_components/ItemPhoto";
import { photoFor } from "../store/_components/pickPhoto";
import { ConnectedOnly } from "../store/forecast/_shared/Connected";
import { useLoad } from "../store/_components/useLoad";
import styles from "./register.module.css";
import { SAMPLE_ITEMS, SAMPLE_SALES, type SaleLine } from "./_samples";
import type { Item } from "@/lib/types";

interface RecentSale {
  key: string;
  at: string;
  lines: SaleLine[];
  total: number;
}

const DEMO_KEY = "fk_live_demo_sample_key";

function newKey(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
}

/** Now, in Vietnam time (UTC+7), as the contract expects. */
function nowIso(): string {
  return `${new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 19)}+07:00`;
}

function Register() {
  const toast = useToast();
  const items = useLoad(() => api.store.items({ limit: 100 }));
  const [feedKey, setFeedKey] = useState(USE_SAMPLES ? DEMO_KEY : "");
  const [cart, setCart] = useState<Record<number, number>>({});
  const [recent, setRecent] = useState<RecentSale[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Sample mode returns a single item; show the fuller made-up menu so the screen is usable.
  const real = (items.data?.items ?? []).filter((i) => i.active);
  const menu: Item[] = USE_SAMPLES && real.length < 3 ? SAMPLE_ITEMS : real;
  const byId = new Map(menu.map((i) => [i.id, i]));
  const cartLines = Object.entries(cart)
    .map(([id, units]) => ({ item: byId.get(Number(id)), units }))
    .filter((l): l is { item: Item; units: number } => !!l.item && l.units > 0);
  const total = cartLines.reduce((sum, l) => sum + l.item.regular_price_vnd * l.units, 0);

  function change(id: number, delta: number) {
    setNotice(null);
    setCart((c) => {
      const next = (c[id] ?? 0) + delta;
      const copy = { ...c };
      if (next <= 0) delete copy[id];
      else copy[id] = Math.min(next, 99);
      return copy;
    });
  }

  function keyOk(): boolean {
    if (feedKey.trim()) return true;
    setError("Enter your feed key first. It is shown once when you switch to connected mode.");
    return false;
  }

  async function complete() {
    if (cartLines.length === 0 || !keyOk()) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    const at = nowIso();
    const key = newKey();
    try {
      await api.feed.sendSales(
        feedKey.trim(),
        { sales: cartLines.map((l) => ({ item: l.item.name, units: l.units, sold_at: at })) },
        key,
      );
      const lines = cartLines.map((l) => ({ name: l.item.name, units: l.units, price: l.item.regular_price_vnd }));
      setRecent((r) => [{ key, at, total, lines }, ...r].slice(0, 8));
      setCart({});
      setNotice(`Sale sent: ${formatVnd(total)}.`);
      toast.show("Sale sent");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function sendSamples() {
    if (!keyOk()) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    const sent: RecentSale[] = [];
    try {
      for (const lines of SAMPLE_SALES) {
        const at = nowIso();
        const key = newKey();
        await api.feed.sendSales(feedKey.trim(), { sales: lines.map((l) => ({ item: l.name, units: l.units, sold_at: at })) }, key);
        sent.push({ key, at, lines, total: lines.reduce((n, l) => n + l.units * l.price, 0) });
      }
      setNotice(`Sent ${sent.length} sample sales.`);
    } catch (e) {
      setError(`${errorMessage(e)} ${sent.length} of ${SAMPLE_SALES.length} sample sales were sent.`);
    } finally {
      if (sent.length) setRecent((r) => [...sent.reverse(), ...r].slice(0, 8));
      setBusy(false);
    }
  }

  const count = cartLines.reduce((n, l) => n + l.units, 0);

  return (
    <div className={styles.wrap}>
      <p className={styles.proto} role="note">Prototype register. No real store is connected.</p>

      <div className={styles.layout}>
        <div className={styles.stack}>
          <section aria-label="Items">
            {items.loading && (
              <div className={styles.items} role="status" aria-label="Loading items">
                <Skeleton height={170} radius={24} />
                <Skeleton height={170} radius={24} />
                <Skeleton height={170} radius={24} />
              </div>
            )}
            {items.error && <ErrorMessage message={items.error} onRetry={items.reload} />}
            {!items.loading && !items.error && menu.length === 0 && (
              <EmptyState title="No items yet" action={<Button href="/store/new">New listing</Button>}>
                Add an item on the New listing page first, then come back.
              </EmptyState>
            )}
            <div className={`${styles.items} stagger`}>
              {menu.map((i) => {
                const n = cart[i.id] ?? 0;
                return (
                  <button
                    key={i.id}
                    type="button"
                    className={styles.item}
                    onClick={() => change(i.id, 1)}
                    aria-label={`Add ${i.name}, ${formatVnd(i.regular_price_vnd)}${n ? `, ${n} in this sale` : ""}`}
                  >
                    <span className={styles.itemPhoto}><ItemPhoto image={photoFor(i.name, i.category, i.id)} /></span>
                    <span className={styles.itemName}>{i.name}</span>
                    <span className={styles.itemPrice}>{formatVnd(i.regular_price_vnd)}</span>
                    {n > 0 && <span key={n} className={styles.badge} aria-hidden="true">{n}</span>}
                  </button>
                );
              })}
            </div>
          </section>

          <details className={styles.more}>
            <summary>Feed key and sample sales</summary>
            <div>
              <div className="field">
                <label htmlFor="feed-key">Store feed key</label>
                <input
                  id="feed-key"
                  type="password"
                  autoComplete="off"
                  value={feedKey}
                  onChange={(e) => setFeedKey(e.target.value)}
                  placeholder="fk_live_demo_..."
                />
                <p className={styles.meta}>
                  {USE_SAMPLES
                    ? "A sample key is filled in and nothing leaves this browser."
                    : "Paste the prototype key shown when you switched to connected mode. It is kept on this screen only, not saved."}
                </p>
              </div>
              <Button variant="secondary" onClick={sendSamples} disabled={busy}>Send 5 sample sales</Button>
            </div>
          </details>
        </div>

        <div className={styles.stack}>
          <section className={styles.receipt} aria-label="Current sale">
            <h2>Current sale</h2>
            {cartLines.length === 0 ? (
              <p className="muted" style={{ textAlign: "center" }}>Nothing added yet. Tap an item.</p>
            ) : (
              cartLines.map((l) => (
                <div key={l.item.id} className={styles.line}>
                  <div>
                    <p className={styles.lineName}>{l.item.name}</p>
                    <p className={styles.meta}>{formatVnd(l.item.regular_price_vnd * l.units)}</p>
                  </div>
                  <Stepper value={l.units} onChange={(v) => change(l.item.id, v - l.units)} min={0} max={99} label={l.item.name} />
                </div>
              ))
            )}
            <div className={styles.total}>
              <span>Total</span>
              <span>{formatVnd(total)}</span>
            </div>
            {error && <ErrorMessage message={error} />}
            {notice && <p className={styles.ok} role="status">{notice}</p>}
          </section>

          <Card title="Last sales">
            {recent.length === 0 ? (
              <p className="muted">No sales sent in this visit yet.</p>
            ) : (
              <ul className={styles.recent}>
                {recent.map((r) => (
                  <li key={r.key}>
                    <strong>{formatVnd(r.total)}</strong>
                    <p className={styles.meta}>
                      {formatTime(r.at)} · {r.lines.map((l) => `${l.units} × ${l.name}`).join(", ")}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
      {count > 0 && (
        <StickyActionBar price={formatVnd(total)} note={`${count} item${count === 1 ? "" : "s"}`}>
          <Button onClick={complete} disabled={busy}>{busy ? "Sending…" : "Complete sale"}</Button>
        </StickyActionBar>
      )}
      <div className="action-spacer" />
    </div>
  );
}

export default function RegisterPage() {
  return <ConnectedOnly title="Register">{() => <Register />}</ConnectedOnly>;
}
