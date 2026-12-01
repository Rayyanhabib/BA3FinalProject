"use client";

import { useEffect, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { formatDate, formatTime, formatWindow } from "@/lib/format";
import { Button, Card, EmptyState, ErrorMessage, StatusChip } from "@/components/ui";
import { CharityPage } from "./_components/CharityNav";
import { fromLocalInput, toLocalInput, useLoad } from "./_components/useLoad";
import styles from "./_components/charity.module.css";
import type { CharityRequest, Notification, NotificationList } from "@/lib/types";

function Notifications({ onOpen }: { onOpen: (requestId: number) => void }) {
  const { data, error, loading, reload, setData } = useLoad<NotificationList>(() => api.notifications.list({}));
  const [err, setErr] = useState<string | null>(null);

  async function open(n: Notification) {
    if (n.kind === "donation_offer") onOpen(n.ref_id);
    if (n.read) return;
    setData((d) =>
      d
        ? { ...d, unread_count: Math.max(0, d.unread_count - 1), items: d.items.map((x) => (x.id === n.id ? { ...x, read: true } : x)) }
        : d,
    );
    try {
      await api.notifications.markRead(n.id);
    } catch (e) {
      setErr(errorMessage(e));
      reload();
    }
  }

  async function readAll() {
    try {
      await api.notifications.markAllRead();
      setData((d) => (d ? { ...d, unread_count: 0, items: d.items.map((x) => ({ ...x, read: true })) } : d));
    } catch (e) {
      setErr(errorMessage(e));
    }
  }

  const unread = data?.unread_count ?? 0;
  return (
    <section className="card" id="notifications" aria-labelledby="notif-title">
      <div className={`card-title ${styles.head}`}>
        <h2 id="notif-title" style={{ margin: 0, font: "inherit" }}>
          Notifications
          {unread > 0 && (
            <span className={styles.count}>
              {unread}
              <span className="sr-only"> unread</span>
            </span>
          )}
        </h2>
        {unread > 0 && (
          <Button variant="ghost" onClick={readAll}>
            Mark all as read
          </Button>
        )}
      </div>
      <div className="card-body">
        {err && <ErrorMessage message={err} />}
        {error ? (
          <ErrorMessage message={error} onRetry={reload} />
        ) : loading ? (
          <p className="muted">Loading notifications…</p>
        ) : !data?.items.length ? (
          <p className="muted">No notifications yet. New offers from stores show up here.</p>
        ) : (
          <ul className={styles.notif}>
            {data.items.map((n) => (
              <li key={n.id}>
                <button type="button" className={styles.notifBtn} onClick={() => open(n)}>
                  <span className={`${styles.dot} ${n.read ? styles.dotRead : ""}`} aria-hidden="true" />
                  <span>
                    <span style={{ fontWeight: n.read ? 400 : 700 }}>{n.body}</span>
                    <span className={styles.meta}>
                      {" "}
                      {n.read ? "Read" : "Unread"} · {formatDate(n.created_at)} {formatTime(n.created_at)}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function RequestCard({ r, highlighted, onDone }: { r: CharityRequest; highlighted: boolean; onDone: (id: number) => void }) {
  const [confirming, setConfirming] = useState(false);
  const [time, setTime] = useState(toLocalInput(r.offer_start));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const min = toLocalInput(r.offer_start);
  const max = toLocalInput(r.offer_end);

  async function accept(e: React.FormEvent) {
    e.preventDefault();
    if (!time || time < min || time > max) {
      return setError(`Pick a pickup time between ${formatTime(r.offer_start)} and ${formatTime(r.offer_end)}.`);
    }
    setBusy(true);
    setError(null);
    try {
      await api.charity.accept(r.id, fromLocalInput(time));
      onDone(r.id);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  async function decline() {
    setBusy(true);
    setError(null);
    try {
      await api.charity.decline(r.id);
      onDone(r.id);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <li id={`request-${r.id}`} className={`${styles.row} ${highlighted ? styles.highlight : ""}`}>
      <div className={styles.rowMain}>
        <p className={styles.rowTitle}>
          {r.quantity} × {r.item_name} <StatusChip status={r.status} />
        </p>
        <p className={styles.meta}>
          {r.store.name} · {r.store.district}
        </p>
        <p className={styles.meta}>
          Pickup window: {formatDate(r.offer_start)}, {formatWindow(r.offer_start, r.offer_end)}
        </p>
      </div>
      {!confirming && (
        <div className={styles.actions}>
          <Button onClick={() => setConfirming(true)} disabled={busy}>
            Accept
          </Button>
          <Button variant="secondary" onClick={decline} disabled={busy}>
            Decline
          </Button>
        </div>
      )}
      {error && !confirming && (
        <div className={styles.confirm}>
          <ErrorMessage message={error} />
        </div>
      )}
      {confirming && (
        <form className={styles.confirm} onSubmit={accept} noValidate>
          {error && <ErrorMessage message={error} />}
          <div className="field">
            <label htmlFor={`pickup-${r.id}`}>Confirm your pickup time</label>
            <input
              id={`pickup-${r.id}`}
              type="datetime-local"
              value={time}
              min={min}
              max={max}
              onChange={(e) => setTime(e.target.value)}
            />
            <p className={styles.meta}>
              Must be inside the window, {formatWindow(r.offer_start, r.offer_end)}. The first charity to accept gets the offer.
            </p>
          </div>
          <div className={styles.actions}>
            <Button type="submit" disabled={busy}>
              {busy ? "Accepting…" : "Confirm pickup time"}
            </Button>
            <Button variant="ghost" onClick={() => setConfirming(false)} disabled={busy}>
              Back
            </Button>
          </div>
        </form>
      )}
    </li>
  );
}

export default function CharityRequests() {
  const { data, error, loading, reload, setData } = useLoad(() => api.charity.requests({}));
  const [highlight, setHighlight] = useState<number | null>(null);

  useEffect(() => {
    if (highlight === null) return;
    document.getElementById(`request-${highlight}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [highlight]);

  function done(id: number) {
    setData((d) => (d ? { ...d, items: d.items.filter((x) => x.id !== id), total: Math.max(0, d.total - 1) } : d));
  }

  return (
    <CharityPage title="Requests" intro="Food that stores offered to charities. Accept and choose a pickup time, or decline. Demo data.">
      <div className={styles.stack}>
        <Notifications onOpen={(id) => setHighlight(id)} />
        <Card title="Open requests">
          {error ? (
            <ErrorMessage message={error} onRetry={reload} />
          ) : loading ? (
            <p className="muted">Loading requests…</p>
          ) : !data?.items.length ? (
            <EmptyState title="No open requests">When a store offers unsold food, it appears here.</EmptyState>
          ) : (
            <ul className={styles.rows}>
              {data.items.map((r) => (
                <RequestCard key={r.id} r={r} highlighted={highlight === r.id} onDone={done} />
              ))}
            </ul>
          )}
        </Card>
      </div>
    </CharityPage>
  );
}
