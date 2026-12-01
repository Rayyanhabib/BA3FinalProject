"use client";

import { useEffect, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { formatDate, formatTime, formatWindow } from "@/lib/format";
import { BottomSheet, Button, EmptyState, ErrorMessage, Skeleton, StatusChip, SuccessCheck, useToast } from "@/components/ui";
import { Icon } from "@/components/icons";
import { CharityPage } from "./_components/CharityNav";
import { CardSkeleton } from "./_components/CardSkeleton";
import { FoodPhoto } from "./_components/FoodPhoto";
import { photoFor } from "./_components/photo";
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
      <div className={styles.head}>
        <h2 id="notif-title">
          Notifications
          {unread > 0 && (
            <span className={styles.count}>
              {unread}
              <span className="sr-only"> unread</span>
            </span>
          )}
        </h2>
        {unread > 0 && (
          <Button variant="ghost" size="sm" onClick={readAll}>
            Mark all as read
          </Button>
        )}
      </div>
      {err && <ErrorMessage message={err} />}
      {error ? (
        <ErrorMessage message={error} onRetry={reload} />
      ) : loading ? (
        <Skeleton lines={2} height={18} />
      ) : !data?.items.length ? (
        <p className="muted" style={{ margin: 0 }}>
          No notifications yet. New offers from stores show up here.
        </p>
      ) : (
        <ul className={styles.notif}>
          {data.items.map((n) => (
            <li key={n.id}>
              <button type="button" className={styles.notifBtn} onClick={() => open(n)}>
                <span className={`${styles.dot} ${n.read ? styles.dotRead : ""}`} aria-hidden="true" />
                <span>
                  <span style={{ fontWeight: n.read ? 400 : 700 }}>{n.body}</span>
                  <span className={styles.meta} style={{ display: "block" }}>
                    {n.read ? "Read" : "Unread"} · {formatDate(n.created_at)} {formatTime(n.created_at)}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

type Action = { kind: "accept" | "decline"; request: CharityRequest };

/** Three quick picks inside the offer window: start, middle, and 30 minutes before the end. */
function quickTimes(r: CharityRequest): { label: string; value: string }[] {
  const s = new Date(r.offer_start).getTime();
  const e = new Date(r.offer_end).getTime();
  const picks = [
    { label: "Start of window", t: s },
    { label: "Middle", t: Math.round((s + e) / 2) },
    { label: "Near the end", t: e - 30 * 60000 },
  ];
  return picks.filter((p) => p.t >= s && p.t <= e).map((p) => ({ label: p.label, value: toLocalInput(new Date(p.t).toISOString()) }));
}

function RequestSheet({
  action,
  onClose,
  onFinished,
}: {
  action: Action | null;
  onClose: () => void;
  /** Called after the sheet closes following a successful accept or decline. */
  onFinished: (id: number) => void;
}) {
  const toast = useToast();
  const r = action?.request ?? null;
  const [time, setTime] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (r) {
      setTime(toLocalInput(r.offer_start));
      setError(null);
      setBusy(false);
      setDone(false);
    }
  }, [r]);

  if (!action || !r) return <BottomSheet open={false} onClose={onClose} title="" children={null} />;

  const min = toLocalInput(r.offer_start);
  const max = toLocalInput(r.offer_end);
  const photo = photoFor(r.item_name, r.id);

  function close() {
    if (busy) return;
    const finished = done;
    onClose();
    if (finished && r) onFinished(r.id);
  }

  async function accept() {
    if (!r) return;
    if (!time || time < min || time > max) {
      return setError(`Pick a pickup time between ${formatTime(r.offer_start)} and ${formatTime(r.offer_end)}.`);
    }
    setBusy(true);
    setError(null);
    try {
      await api.charity.accept(r.id, fromLocalInput(time));
      setDone(true);
      toast.show("Pickup booked", { tone: "success" });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function decline() {
    if (!r) return;
    setBusy(true);
    setError(null);
    try {
      await api.charity.decline(r.id);
      toast.show("Offer declined");
      setBusy(false);
      onClose();
      onFinished(r.id);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  const food = (
    <div className={styles.sheetFood}>
      <span className={styles.sheetThumb}>
        <FoodPhoto image={photo} />
      </span>
      <div>
        <p style={{ fontWeight: 700 }}>
          {r.quantity} × {r.item_name}
        </p>
        <p className={styles.meta}>
          {r.store.name} · {r.store.district}
        </p>
      </div>
    </div>
  );

  if (action.kind === "decline") {
    return (
      <BottomSheet open onClose={close} title="Decline this offer?">
        <div data-role="charity">
        {food}
        {error && <ErrorMessage message={error} />}
        <p className="muted" style={{ marginTop: 0 }}>
          The store will offer the food to another charity.
        </p>
        <div className={styles.sheetActions}>
          <Button variant="danger" block onClick={decline} disabled={busy}>
            {busy ? "Declining…" : "Decline offer"}
          </Button>
          <Button variant="ghost" block onClick={close} disabled={busy}>
            Keep it
          </Button>
        </div>
      </div>
      </BottomSheet>
    );
  }

  if (done) {
    return (
      <BottomSheet open onClose={close} title="Accepted">
        <div data-role="charity">
        <div className={styles.success}>
          <SuccessCheck />
          <h3>Pickup booked</h3>
          <p>
            {r.quantity} × {r.item_name} from {r.store.name}, {formatDate(time ? fromLocalInput(time) : r.offer_start)} at{" "}
            {formatTime(fromLocalInput(time))}.
          </p>
          <div className={styles.sheetActions}>
            <Button block href="/charity/accepted">
              See my pickups
            </Button>
            <Button variant="ghost" block onClick={close}>
              Back to requests
            </Button>
          </div>
        </div>
      </div>
      </BottomSheet>
    );
  }

  return (
    <BottomSheet open onClose={close} title="Confirm pickup time">
        <div data-role="charity">
      {food}
      {error && <ErrorMessage message={error} />}
      <div className="field" style={{ marginBottom: 0 }}>
        <label htmlFor="pickup-time">When will you collect it?</label>
        <div className={styles.quick} role="group" aria-label="Quick picks">
          {quickTimes(r).map((q) => (
            <button key={q.label} type="button" className={styles.quickBtn} aria-pressed={time === q.value} onClick={() => setTime(q.value)}>
              {q.label}
            </button>
          ))}
        </div>
        <input id="pickup-time" type="datetime-local" value={time} min={min} max={max} onChange={(e) => setTime(e.target.value)} />
        <p className={styles.meta}>
          Must be inside the window, {formatWindow(r.offer_start, r.offer_end)}. The first charity to accept gets the offer.
        </p>
      </div>
      <div className={styles.safety}>
        <p>The store and your charity both stay responsible for handling the food safely. Check it when you collect it.</p>
      </div>
      <div className={styles.sheetActions}>
        <Button block onClick={accept} disabled={busy}>
          {busy ? "Accepting…" : "Confirm pickup"}
        </Button>
      </div>
    </div>
      </BottomSheet>
  );
}

function RequestCard({
  r,
  highlighted,
  leaving,
  onAccept,
  onDecline,
}: {
  r: CharityRequest;
  highlighted: boolean;
  leaving: boolean;
  onAccept: () => void;
  onDecline: () => void;
}) {
  return (
    <li id={`request-${r.id}`} className={`${styles.card} ${highlighted ? styles.highlight : ""} ${leaving ? styles.leaving : ""}`}>
      <div className={styles.cardPhoto}>
        <FoodPhoto image={photoFor(r.item_name, r.id)} />
        <span className={styles.chipSlot}>
          <StatusChip status={r.status} />
        </span>
      </div>
      <div className={styles.cardBody}>
        <h3 className={styles.cardTitle}>
          <span className={styles.qty}>{r.quantity} ×</span> {r.item_name}
        </h3>
        <ul className={styles.facts}>
          <li>
            <Icon name="store" size={20} />
            <span>
              {r.store.name} · {r.store.district}
            </span>
          </li>
          <li>
            <Icon name="clock" size={20} />
            <span>
              Pickup window: {formatDate(r.offer_start)}, {formatWindow(r.offer_start, r.offer_end)}
            </span>
          </li>
        </ul>
        <div className={styles.cardActions}>
          <Button className={styles.grow} onClick={onAccept}>
            Accept
          </Button>
          <Button variant="ghost" onClick={onDecline}>
            Decline
          </Button>
        </div>
      </div>
    </li>
  );
}

export default function CharityRequests() {
  const { data, error, loading, reload, setData } = useLoad(() => api.charity.requests({}));
  const [highlight, setHighlight] = useState<number | null>(null);
  const [action, setAction] = useState<Action | null>(null);
  const [leaving, setLeaving] = useState<number | null>(null);

  useEffect(() => {
    if (highlight === null) return;
    document.getElementById(`request-${highlight}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [highlight]);

  function finished(id: number) {
    setLeaving(id);
    window.setTimeout(() => {
      setData((d) => (d ? { ...d, items: d.items.filter((x) => x.id !== id), total: Math.max(0, d.total - 1) } : d));
      setLeaving(null);
    }, 220);
  }

  return (
    <CharityPage title="Requests" intro="Food that stores offered to charities. Accept and choose a pickup time, or decline.">
      <div className={styles.stack}>
        <Notifications onOpen={(id) => setHighlight(id)} />
        <div>
          <div className={styles.sectionHead}>
            <h2>Open requests</h2>
          </div>
          {error ? (
            <ErrorMessage message={error} onRetry={reload} />
          ) : loading ? (
            <CardSkeleton />
          ) : !data?.items.length ? (
            <EmptyState
              title="No open requests"
              action={
                <Button variant="secondary" href="/charity/accepted">
                  See accepted pickups
                </Button>
              }
            >
              When a store offers unsold food, it appears here. Check back later, or look at the pickups you already accepted.
            </EmptyState>
          ) : (
            <ul className={`${styles.cards} stagger`}>
              {data.items.map((r) => (
                <RequestCard
                  key={r.id}
                  r={r}
                  highlighted={highlight === r.id}
                  leaving={leaving === r.id}
                  onAccept={() => setAction({ kind: "accept", request: r })}
                  onDecline={() => setAction({ kind: "decline", request: r })}
                />
              ))}
            </ul>
          )}
        </div>
      </div>
      <RequestSheet action={action} onClose={() => setAction(null)} onFinished={finished} />
    </CharityPage>
  );
}
