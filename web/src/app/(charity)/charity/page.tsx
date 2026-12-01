"use client";

import { useEffect, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import {
  formatDate,
  formatMoney,
  formatTime,
  formatWindow,
} from "@/lib/format";
import { altFor } from "@/lib/images";
import {
  BottomSheet,
  Button,
  Card,
  EmptyState,
  ErrorMessage,
  ListingCard,
  Skeleton,
  SuccessCheck,
  useToast,
} from "@/components/ui";
import { CharityPage } from "./_components/CharityNav";
import { CardSkeleton } from "./_components/CardSkeleton";
import { FoodPhoto } from "./_components/FoodPhoto";
import { photoFor } from "./_components/photo";
import {
  dayKey,
  fromLocalInput,
  toLocalInput,
  useLoad,
} from "./_components/useLoad";
import styles from "./_components/charity.module.css";
import type {
  CharityRequest,
  Notification,
  NotificationList,
} from "@/lib/types";

function Notifications({ onOpen }: { onOpen: (requestId: number) => void }) {
  const { data, error, loading, reload, setData } = useLoad<NotificationList>(
    () => api.notifications.list({}),
  );
  const [err, setErr] = useState<string | null>(null);

  async function open(n: Notification) {
    if (n.kind === "donation_offer") onOpen(n.ref_id);
    if (n.read) return;
    setData((d) =>
      d
        ? {
            ...d,
            unread_count: Math.max(0, d.unread_count - 1),
            items: d.items.map((x) =>
              x.id === n.id ? { ...x, read: true } : x,
            ),
          }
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
      setData((d) =>
        d
          ? {
              ...d,
              unread_count: 0,
              items: d.items.map((x) => ({ ...x, read: true })),
            }
          : d,
      );
    } catch (e) {
      setErr(errorMessage(e));
    }
  }

  const unread = data?.unread_count ?? 0;
  return (
    <Card as="section">
      <div className={styles.head}>
        <h2>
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
            Mark all read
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
          No notifications yet.
        </p>
      ) : (
        <ul className={styles.notif}>
          {data.items.map((n) => (
            <li key={n.id}>
              <button
                type="button"
                className={styles.notifBtn}
                onClick={() => open(n)}
              >
                <span
                  className={`${styles.dot} ${n.read ? styles.dotRead : ""}`}
                  aria-hidden="true"
                />
                <span>
                  <span style={{ fontWeight: n.read ? 400 : 700 }}>
                    {n.body}
                  </span>
                  <span className={styles.meta} style={{ display: "block" }}>
                    {formatDate(n.created_at)} {formatTime(n.created_at)}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

type Action = { kind: "accept" | "decline"; request: CharityRequest };

/** Three quick picks inside the offer window: start, middle, and 30 minutes before the end. */
function quickTimes(r: CharityRequest): { label: string; value: string }[] {
  const s = new Date(r.offer_start).getTime();
  const e = new Date(r.offer_end).getTime();
  const picks = [
    { label: "Start", t: s },
    { label: "Middle", t: Math.round((s + e) / 2) },
    { label: "Near the end", t: e - 30 * 60000 },
  ];
  return picks
    .filter((p) => p.t >= s && p.t <= e)
    .map((p) => ({
      label: p.label,
      value: toLocalInput(new Date(p.t).toISOString()),
    }));
}

function RequestSheet({
  action,
  onClose,
  onFinished,
  onDecline,
}: {
  action: Action | null;
  onClose: () => void;
  /** Called after the sheet closes following a successful accept or decline. */
  onFinished: (id: number) => void;
  /** Switches the sheet to the decline step. */
  onDecline: (r: CharityRequest) => void;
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

  if (!action || !r)
    return (
      <BottomSheet open={false} onClose={onClose} title="" children={null} />
    );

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
      return setError(
        `Pick a time between ${formatTime(r.offer_start)} and ${formatTime(r.offer_end)}.`,
      );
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
              {r.quantity} × {r.item_name} from {r.store.name},{" "}
              {formatDate(fromLocalInput(time))} at{" "}
              {formatTime(fromLocalInput(time))}.
            </p>
            <div className={styles.sheetActions}>
              <Button block href="/charity/accepted">
                See my pickups
              </Button>
            </div>
          </div>
        </div>
      </BottomSheet>
    );
  }

  return (
    <BottomSheet open onClose={close} title="Pick a pickup time">
      <div data-role="charity">
        {food}
        {error && <ErrorMessage message={error} />}
        <div className="field" style={{ marginBottom: 0 }}>
          <label htmlFor="pickup-time">
            Pickup time ({formatWindow(r.offer_start, r.offer_end)})
          </label>
          <div className={styles.quick} role="group" aria-label="Quick picks">
            {quickTimes(r).map((q) => (
              <button
                key={q.label}
                type="button"
                className={styles.quickBtn}
                aria-pressed={time === q.value}
                onClick={() => setTime(q.value)}
              >
                {q.label}
              </button>
            ))}
          </div>
          <input
            id="pickup-time"
            type="datetime-local"
            value={time}
            min={min}
            max={max}
            onChange={(e) => setTime(e.target.value)}
          />
        </div>
        <div className={styles.sheetActions}>
          <Button block onClick={accept} disabled={busy}>
            {busy ? "Accepting…" : "Accept"}
          </Button>
          <Button
            variant="ghost"
            block
            onClick={() => onDecline(r)}
            disabled={busy}
          >
            Decline
          </Button>
        </div>
      </div>
    </BottomSheet>
  );
}

/** Red heads-up when the pickup window closes within three hours of now. */
function urgency(r: CharityRequest): string | undefined {
  const left = new Date(r.offer_end).getTime() - Date.now();
  return left > 0 && left <= 3 * 3600000
    ? `Pickup ends ${formatTime(r.offer_end)}`
    : undefined;
}

function RequestCard({ r, onOpen }: { r: CharityRequest; onOpen: () => void }) {
  const photo = photoFor(r.item_name, r.id);
  const today = dayKey(r.offer_start) === dayKey(new Date().toISOString());
  const name = `${r.quantity} × ${r.item_name}`;
  return (
    <ListingCard
      photo={photo.path}
      photoAlt={altFor(photo)}
      name={name}
      shop={`${r.store.name} · ${r.store.district}`}
      warning={urgency(r)}
      meta={
        today
          ? formatWindow(r.offer_start, r.offer_end)
          : `${formatDate(r.offer_start)}, ${formatTime(r.offer_start)}`
      }
      price={formatMoney(0)}
      discountLabel="FREE"
      onAdd={onOpen}
      addLabel={`Accept ${name}`}
    />
  );
}

export default function CharityRequests() {
  const { data, error, loading, reload, setData } = useLoad(() =>
    api.charity.requests({}),
  );
  const [highlight, setHighlight] = useState<number | null>(null);
  const [action, setAction] = useState<Action | null>(null);

  useEffect(() => {
    if (highlight === null) return;
    document
      .getElementById(`request-${highlight}`)
      ?.scrollIntoView({ block: "center" });
  }, [highlight]);

  function finished(id: number) {
    setData((d) =>
      d
        ? {
            ...d,
            items: d.items.filter((x) => x.id !== id),
            total: Math.max(0, d.total - 1),
          }
        : d,
    );
  }

  return (
    <CharityPage title="Requests">
      <div className={styles.stack}>
        <div>
          {error ? (
            <ErrorMessage message={error} onRetry={reload} />
          ) : loading ? (
            <CardSkeleton />
          ) : !data?.items.length ? (
            <EmptyState title="No offers right now">
              Stores post free food here. Check back soon.
            </EmptyState>
          ) : (
            <ul className={`listing-grid ${styles.grid}`}>
              {data.items.map((r) => (
                <li
                  key={r.id}
                  id={`request-${r.id}`}
                  className={`${styles.gridItem} ${highlight === r.id ? styles.highlight : ""}`}
                >
                  <RequestCard
                    r={r}
                    onOpen={() => setAction({ kind: "accept", request: r })}
                  />
                </li>
              ))}
            </ul>
          )}
        </div>
        <Notifications onOpen={(id) => setHighlight(id)} />
      </div>
      <RequestSheet
        action={action}
        onClose={() => setAction(null)}
        onFinished={finished}
        onDecline={(request) => setAction({ kind: "decline", request })}
      />
    </CharityPage>
  );
}
