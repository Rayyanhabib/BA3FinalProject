"use client";

import { useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { Card, EmptyState, ErrorMessage, Price, StatusChip } from "@/components/ui";
import { formatTime, formatWindow } from "@/lib/format";
import type { Suggestion } from "@/lib/types";
import { ConnectedOnly, Demo, styles } from "../forecast/_shared/Connected";
import { useAsync } from "../forecast/_shared/useAsync";

function withTime(iso: string, hhmm: string): string {
  return `${iso.slice(0, 11)}${hhmm}:00+07:00`;
}

function SuggestionCard({ s, onChange }: { s: Suggestion; onChange: (s: Suggestion) => void }) {
  const [editing, setEditing] = useState(false);
  const [qty, setQty] = useState(String(s.quantity));
  const [price, setPrice] = useState(String(s.price_vnd));
  const [end, setEnd] = useState(formatTime(s.pickup_end));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const open = s.status === "open";

  async function approve(override?: { quantity: number; price_vnd: number; pickup_end: string }) {
    setBusy(true);
    setError(null);
    try {
      const res = await api.suggestions.approve(s.id, override);
      onChange({ ...s, ...(override ?? {}), status: res.suggestion_status });
      setEditing(false);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function skip() {
    setBusy(true);
    setError(null);
    try {
      const res = await api.suggestions.skip(s.id);
      onChange({ ...s, status: res.status });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    const q = Number(qty);
    const p = Number(price);
    if (!Number.isInteger(q) || q < 1) return setError("Quantity must be a whole number of at least 1.");
    if (!Number.isFinite(p) || p < 0 || p > s.regular_price_vnd) return setError("Price must be between 0 and the regular price.");
    if (!/^\d{2}:\d{2}$/.test(end)) return setError("Enter the pickup end time.");
    void approve({ quantity: q, price_vnd: p, pickup_end: withTime(s.pickup_end, end) });
  }

  return (
    <Card as="article" title={s.item_name}>
      <p style={{ margin: 0 }}>
        <StatusChip status={s.status} />
      </p>
      <dl className={styles.facts}>
        <dt>Quantity</dt>
        <dd>{s.quantity}<Demo /></dd>
        <dt>Price</dt>
        <dd><Price price={s.price_vnd} regular={s.regular_price_vnd} /></dd>
        <dt>Discount</dt>
        <dd>{s.discount_pct}%<Demo /></dd>
        <dt>Pickup</dt>
        <dd>{formatWindow(s.pickup_start, s.pickup_end)}</dd>
      </dl>
      <p className="muted">{s.reason}</p>
      {error && <ErrorMessage message={error} />}
      {editing && open ? (
        <form onSubmit={saveEdit}>
          <div className="field">
            <label htmlFor={`q-${s.id}`}>Quantity</label>
            <input id={`q-${s.id}`} type="number" min={1} value={qty} onChange={(e) => setQty(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor={`p-${s.id}`}>Price (VND)</label>
            <input id={`p-${s.id}`} type="number" min={0} max={s.regular_price_vnd} step={500} value={price} onChange={(e) => setPrice(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor={`e-${s.id}`}>Pickup ends</label>
            <input id={`e-${s.id}`} type="time" value={end} onChange={(e) => setEnd(e.target.value)} />
          </div>
          <div className={styles.actions}>
            <button type="submit" className="btn btn-primary" disabled={busy}>Approve with changes</button>
            <button type="button" className="btn btn-ghost" onClick={() => setEditing(false)}>Cancel</button>
          </div>
        </form>
      ) : (
        open && (
          <div className={styles.actions}>
            <button type="button" className="btn btn-primary" disabled={busy} onClick={() => approve()}>Approve</button>
            <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => setEditing(true)}>Edit</button>
            <button type="button" className="btn btn-ghost" disabled={busy} onClick={skip}>Skip</button>
          </div>
        )
      )}
      {!open && (
        <p className="muted" style={{ margin: 0 }}>
          {s.status === "skipped" ? "Skipped. No listing was created." : "A listing was created. See it under Listings."}
        </p>
      )}
    </Card>
  );
}

export default function SuggestionsPage() {
  return (
    <ConnectedOnly title="Suggested listings">
      {() => <Suggestions />}
    </ConnectedOnly>
  );
}

function Suggestions() {
  const { data, error, loading, reload, setData } = useAsync(() => api.suggestions.list(), []);
  if (error) return <ErrorMessage message={error} onRetry={reload} />;
  if (loading && !data) return <p className="muted" role="status">Loading suggestions...</p>;
  if (!data || data.items.length === 0) {
    return (
      <EmptyState title="No suggestions right now">
        Suggestions appear when the forecast expects leftovers. Nothing is published until you approve it.
      </EmptyState>
    );
  }
  return (
    <div className={styles.stack}>
      <p className="muted" style={{ margin: 0 }}>
        Built from the forecast of expected leftovers. You decide: nothing goes live until you approve it. All figures are demo data.
      </p>
      <div className={styles.cards}>
        {data.items.map((s) => (
          <SuggestionCard
            key={s.id}
            s={s}
            onChange={(next) => setData({ ...data, items: data.items.map((x) => (x.id === next.id ? next : x)) })}
          />
        ))}
      </div>
    </div>
  );
}
