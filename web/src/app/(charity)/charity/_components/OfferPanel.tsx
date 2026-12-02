"use client";

import { useEffect, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { formatDate, formatTime, formatWindow } from "@/lib/format";
import { altFor } from "@/lib/images";
import { Button, Drawer, ErrorMessage, SuccessCheck, useToast } from "@/components/ui";
import { photoFor } from "./photo";
import { Confetti } from "./Confetti";
import { fromLocalInput, toLocalInput } from "./useLoad";
import type { CharityRequest } from "@/lib/types";
import styles from "./charity.module.css";

/** Listings may carry a short description and a list of what a combo includes. */
type WithDetails = { description?: string; includes?: string[] };

/** Three quick picks inside the offer window: start, middle, and 30 minutes before the end. */
function quickTimes(r: CharityRequest): { label: string; value: string }[] {
  const s = new Date(r.offer_start).getTime();
  const e = new Date(r.offer_end).getTime();
  const picks = [
    { label: "Start", t: s },
    { label: "Middle", t: Math.round((s + e) / 2) },
    { label: "Near the end", t: e - 30 * 60000 },
  ];
  return picks.filter((p) => p.t >= s && p.t <= e).map((p) => ({ label: p.label, value: toLocalInput(new Date(p.t).toISOString()) }));
}

/** Right-side panel for one offer: details, pickup time, then Accept (or decline). */
export function OfferPanel({
  request: found,
  openId,
  onClose,
  onAccepted,
  onDeclined,
}: {
  /** The offer named in the URL, if it is still in the list. */
  request: CharityRequest | null;
  /** The offer id in the URL. */
  openId: number | null;
  onClose: () => void;
  /** Called as soon as the offer is accepted, so the list can drop it while the panel shows the confirmation. */
  onAccepted: (id: number) => void;
  onDeclined: (id: number) => void;
}) {
  const toast = useToast();
  const [time, setTime] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [declining, setDeclining] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [burst, setBurst] = useState(0);
  const [snap, setSnap] = useState<CharityRequest | null>(null);
  // After an accept the offer leaves the list; keep showing its confirmation until the panel closes.
  const r = found ?? (done && snap && snap.id === openId ? snap : null);
  const id = found?.id ?? null;

  useEffect(() => {
    if (found) setSnap(found);
  }, [found]);

  useEffect(() => {
    if (id !== null && r) {
      setTime(toLocalInput(r.offer_start));
      setError(null);
      setBusy(false);
      setDeclining(false);
      setDone(null);
    }
    // Reset only when a different offer opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  function close() {
    if (busy) return;
    onClose();
  }

  async function accept() {
    if (!r) return;
    const min = toLocalInput(r.offer_start);
    const max = toLocalInput(r.offer_end);
    if (!time || time < min || time > max) {
      return setError(`Pick a time between ${formatTime(r.offer_start)} and ${formatTime(r.offer_end)}.`);
    }
    setBusy(true);
    setError(null);
    try {
      await api.charity.accept(r.id, fromLocalInput(time));
      setDone(fromLocalInput(time));
      onAccepted(r.id);
      setBurst((n) => n + 1);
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
      onClose();
      onDeclined(r.id);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const photo = r ? photoFor(r.item_name, r.id) : null;
  const details = (r ?? {}) as Partial<CharityRequest> & WithDetails;

  let footer: React.ReactNode;
  if (done) {
    footer = (
      <div className={styles.footerActions} data-role="charity">
        <Button href="/charity/accepted">See my pickups</Button>
      </div>
    );
  } else if (declining) {
    footer = (
      <div className={styles.footerActions} data-role="charity">
        <Button variant="danger" onClick={decline} disabled={busy}>
          {busy ? "Declining…" : "Decline offer"}
        </Button>
        <Button variant="ghost" onClick={() => setDeclining(false)} disabled={busy}>
          Keep it
        </Button>
      </div>
    );
  } else {
    footer = (
      <div className={styles.footerActions} data-role="charity">
        <Button onClick={accept} disabled={busy}>
          {busy ? "Accepting…" : "Accept"}
        </Button>
        <Button variant="ghost" onClick={() => setDeclining(true)} disabled={busy}>
          Decline
        </Button>
      </div>
    );
  }

  return (
    <>
      <Confetti burst={burst} />
      <Drawer open={!!r} onClose={close} title="Offer" width="480px" footer={r ? footer : undefined}>
        {r && photo && (
          <div data-role="charity" className={styles.detail}>
            {error && <ErrorMessage message={error} />}
            {done ? (
              <div className={styles.success}>
                <SuccessCheck />
                <h3>Pickup booked</h3>
                <p>
                  {r.quantity} × {r.item_name} from {r.store.name}, {formatDate(done)} at {formatTime(done)}.
                </p>
              </div>
            ) : declining ? (
              <p>Decline this offer? The store will offer the food to another community partner.</p>
            ) : (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className={styles.bigPhoto} src={photo.path} alt={altFor(photo)} />
                <h3 className={styles.detailName}>{r.item_name}</h3>
                <p className={styles.meta}>
                  {r.store.name} · {r.store.district}
                </p>
                <dl className={styles.facts}>
                  <div>
                    <dt>Quantity</dt>
                    <dd>{r.quantity}</dd>
                  </div>
                  <div>
                    <dt>Pickup window</dt>
                    <dd>
                      {formatDate(r.offer_start)}, {formatWindow(r.offer_start, r.offer_end)}
                    </dd>
                  </div>
                </dl>
                {details.description && <p>{details.description}</p>}
                {!!details.includes?.length && (
                  <>
                    <h4>Includes</h4>
                    <ul className={styles.includes}>
                      {details.includes.map((x) => (
                        <li key={x}>{x}</li>
                      ))}
                    </ul>
                  </>
                )}
                <div className="field" style={{ marginBottom: 0 }}>
                  <label htmlFor="pickup-time">Your pickup time</label>
                  <div className={styles.quick} role="group" aria-label="Quick picks">
                    {quickTimes(r).map((q) => (
                      <button key={q.label} type="button" className={styles.quickBtn} aria-pressed={time === q.value} onClick={() => setTime(q.value)}>
                        {q.label}
                      </button>
                    ))}
                  </div>
                  <input
                    id="pickup-time"
                    type="datetime-local"
                    value={time}
                    min={toLocalInput(r.offer_start)}
                    max={toLocalInput(r.offer_end)}
                    onChange={(e) => setTime(e.target.value)}
                  />
                </div>
              </>
            )}
          </div>
        )}
      </Drawer>
    </>
  );
}
