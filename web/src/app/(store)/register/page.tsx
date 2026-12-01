"use client";

import { useState } from "react";
import { api, errorMessage, USE_SAMPLES } from "@/lib/api";
import { formatTime, formatVnd } from "@/lib/format";
import { Button, Card, EmptyState, ErrorMessage } from "@/components/ui";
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

  return (
    <div className={styles.wrap}>
      <p className={styles.proto} role="note">Prototype register. No real store is connected.</p>
      <p className="lead">Tap items to build a sale, then send it to your sales feed. All items and sales here are demo data.</p>

      <div className={styles.layout}>
        <div className={styles.stack}>
          <Card title="Items">
            {items.loading && <p className="muted" role="status">Loading items...</p>}
            {items.error && <ErrorMessage message={items.error} onRetry={items.reload} />}
            {!items.loading && !items.error && menu.length === 0 && (
              <EmptyState title="No items yet">Add items on the New listing page first, then come back.</EmptyState>
            )}
            <div className={styles.items}>
              {menu.map((i) => (
                <button
                  key={i.id}
                  type="button"
                  className={styles.item}
                  onClick={() => change(i.id, 1)}
                  aria-label={`Add ${i.name}, ${formatVnd(i.regular_price_vnd)}`}
                >
                  <span className={styles.itemName}>{i.name}</span>
                  <span className={styles.itemPrice}>{formatVnd(i.regular_price_vnd)}</span>
                </button>
              ))}
            </div>
          </Card>

          <Card title="Feed key">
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
                  ? "Sample mode: a demo key is filled in and nothing leaves this browser."
                  : "Paste the demo key shown when you switched to connected mode. It is kept on this screen only, not saved."}
              </p>
            </div>
          </Card>
        </div>

        <div className={styles.stack}>
          <Card title="Current sale">
            {cartLines.length === 0 ? (
              <p className="muted">Nothing added yet. Tap an item.</p>
            ) : (
              cartLines.map((l) => (
                <div key={l.item.id} className={styles.line}>
                  <div>
                    <strong>{l.item.name}</strong>
                    <p className={styles.meta}>{formatVnd(l.item.regular_price_vnd * l.units)}</p>
                  </div>
                  <div className={styles.qty}>
                    <button type="button" className={styles.qtyBtn} onClick={() => change(l.item.id, -1)} aria-label={`One less ${l.item.name}`}>-</button>
                    <span className={styles.qtyNum} aria-live="polite">{l.units}</span>
                    <button type="button" className={styles.qtyBtn} onClick={() => change(l.item.id, 1)} aria-label={`One more ${l.item.name}`}>+</button>
                  </div>
                </div>
              ))
            )}
            <div className={styles.total}>
              <span>Total</span>
              <span>{formatVnd(total)}</span>
            </div>
            {error && <ErrorMessage message={error} />}
            {notice && <p className={styles.ok} role="status">{notice}</p>}
            <Button className={styles.big} onClick={complete} disabled={busy || cartLines.length === 0}>
              {busy ? "Sending..." : "Complete sale"}
            </Button>
            <div style={{ marginTop: ".75rem" }}>
              <Button className={styles.big} variant="secondary" onClick={sendSamples} disabled={busy}>
                Send 5 sample sales
              </Button>
            </div>
          </Card>

          <Card title="Last sales">
            {recent.length === 0 ? (
              <p className="muted">No sales sent in this visit yet.</p>
            ) : (
              <ul className={styles.recent}>
                {recent.map((r) => (
                  <li key={r.key}>
                    <strong>{formatVnd(r.total)}</strong>
                    <span className={styles.demo}>Demo data</span>
                    <p className={styles.meta}>
                      {formatTime(r.at)} - {r.lines.map((l) => `${l.units} x ${l.name}`).join(", ")}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return <ConnectedOnly title="Prototype register">{() => <Register />}</ConnectedOnly>;
}
