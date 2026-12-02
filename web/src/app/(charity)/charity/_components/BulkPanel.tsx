"use client";

import { useEffect, useMemo, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { formatDate, formatTime, formatWindow } from "@/lib/format";
import { Button, Drawer, ErrorMessage, SuccessCheck, useToast } from "@/components/ui";
import { Confetti } from "./Confetti";
import { PickupTimePicker } from "./PickupTimePicker";
import { suggestTimes } from "./times";
import { fromLocalInput, toLocalInput } from "./useLoad";
import type { CharityRequest } from "@/lib/types";
import styles from "./charity.module.css";

/**
 * Confirmation panel for accepting several offers at once. Offers whose pickup windows overlap share one pickup time;
 * otherwise each gets its own earliest suggested time, shown in the list. Nothing is accepted until the button is pressed.
 */
export function BulkPanel({
  offers,
  open,
  onClose,
  onAccepted,
}: {
  offers: CharityRequest[];
  open: boolean;
  onClose: () => void;
  /** Called with the ids that were accepted. */
  onAccepted: (ids: number[]) => void;
}) {
  const toast = useToast();
  const [snapshot, setSnapshot] = useState<CharityRequest[]>([]);
  const [time, setTime] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<number | null>(null);
  const [burst, setBurst] = useState(0);

  // Freeze the list when the panel opens, so accepting does not change what the panel shows.
  useEffect(() => {
    if (open) {
      setSnapshot(offers);
      setError(null);
      setBusy(false);
      setDone(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const list = open ? snapshot : [];
  const shared = useMemo(() => {
    if (!list.length) return null;
    const start = Math.max(...list.map((o) => new Date(o.offer_start).getTime()));
    const end = Math.min(...list.map((o) => new Date(o.offer_end).getTime()));
    return start <= end ? { start: new Date(start).toISOString(), end: new Date(end).toISOString() } : null;
  }, [list]);

  useEffect(() => {
    if (shared) setTime(suggestTimes(shared.start, shared.end)[0].value);
  }, [shared]);

  /** The pickup time each offer will get. */
  function timeFor(o: CharityRequest): string {
    return shared ? fromLocalInput(time) : fromLocalInput(suggestTimes(o.offer_start, o.offer_end)[0].value);
  }

  async function accept() {
    if (shared) {
      const min = toLocalInput(shared.start);
      const max = toLocalInput(shared.end);
      if (!time || time < min || time > max) return setError(`Pick a time between ${formatTime(shared.start)} and ${formatTime(shared.end)}.`);
    }
    setBusy(true);
    setError(null);
    const ok: number[] = [];
    let failed: string | null = null;
    for (const o of list) {
      try {
        await api.charity.accept(o.id, timeFor(o));
        ok.push(o.id);
      } catch (e) {
        failed = errorMessage(e);
        break;
      }
    }
    if (ok.length) onAccepted(ok);
    setBusy(false);
    if (failed) {
      setSnapshot((cur) => cur.filter((o) => !ok.includes(o.id)));
      setError(`${ok.length} accepted. The rest were not: ${failed}`);
      return;
    }
    setDone(ok.length);
    setBurst((n) => n + 1);
    toast.show("Pickups booked", { tone: "success" });
  }

  const count = list.length;
  return (
    <>
      <Confetti burst={burst} />
      <Drawer
        open={open}
        onClose={() => !busy && onClose()}
        title={done ? "Accepted" : `Accept ${count} ${count === 1 ? "offer" : "offers"}`}
        width="480px"
        footer={
          <div className={styles.footerActions} data-role="charity">
            {done ? (
              <Button href="/charity/accepted">See my pickups</Button>
            ) : (
              <Button onClick={accept} disabled={busy || !count}>
                {busy ? "Accepting…" : `Accept ${count}`}
              </Button>
            )}
          </div>
        }
      >
        <div data-role="charity" className={styles.detail}>
          {error && <ErrorMessage message={error} />}
          {done ? (
            <div className={styles.success}>
              <SuccessCheck />
              <h3>{done} pickups booked</h3>
              <p>They are on your Accepted page.</p>
            </div>
          ) : (
            <>
              <ul className={styles.bulkList}>
                {list.map((o) => (
                  <li key={o.id} className={styles.bulkItem}>
                    <span className={styles.bulkName}>
                      {o.quantity} × {o.item_name}
                    </span>
                    <span className={styles.meta}>
                      {o.store.name} · {formatDate(o.offer_start)}, {formatWindow(o.offer_start, o.offer_end)}
                    </span>
                    {!shared && <span className={styles.pickup}>Pickup {formatTime(timeFor(o))}</span>}
                  </li>
                ))}
              </ul>
              {shared ? (
                <PickupTimePicker start={shared.start} end={shared.end} value={time} onChange={setTime} />
              ) : (
                <p className={styles.meta}>The pickup windows differ, so each offer gets its earliest time.</p>
              )}
            </>
          )}
        </div>
      </Drawer>
    </>
  );
}
