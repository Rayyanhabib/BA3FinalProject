"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { BottomSheet, Button, Card, EmptyState, ErrorMessage, Skeleton, useToast } from "@/components/ui";
import { formatTime } from "@/lib/format";
import { altFor } from "@/lib/images";
import type { Confidence, ForecastItem } from "@/lib/types";
import { ConnectedOnly } from "./_shared/Connected";
import { addDays, dayNum, itemPhoto, longDate, plural, weekday } from "./_shared/helpers";
import { useAsync } from "./_shared/useAsync";
import styles from "./forecast.module.css";

const POLL_MS = 15000;

const CONF: Record<Confidence, { label: string; tone: string; help: string }> = {
  high: { label: "Reliable", tone: "good", help: "Plenty of sales history." },
  medium: { label: "Fairly sure", tone: "info", help: "A fair amount of sales history." },
  low: { label: "Rough guess", tone: "warn", help: "Little sales history, so treat this as rough." },
  "cold start": { label: "New item", tone: "muted", help: "A new item, so this is a starting guess." },
};

function Chip({ c }: { c: Confidence }) {
  return <span className={`chip chip-${CONF[c].tone}`}>{CONF[c].label}</span>;
}

function RangeBar({ it }: { it: ForecastItem }) {
  const top = Math.max(it.high_90, it.recommended_make, 1) * 1.1;
  const pct = (v: number) => `${Math.min(100, Math.max(0, (v / top) * 100))}%`;
  return (
    <div className={styles.range}>
      <div className={styles.track} aria-hidden="true">
        <span className={styles.band} style={{ left: pct(it.low_10), width: `${((it.high_90 - it.low_10) / top) * 100}%` }} />
        <span className={styles.mid} style={{ left: pct(it.forecast_median) }} />
      </div>
      <span className={styles.rangeText}>Likely sales: {it.low_10} to {it.high_90}</span>
    </div>
  );
}

function chanceWords(out: number): string {
  if (out < 8) return "Less than 1 day in 10.";
  const days = Math.round(out / 10);
  return `About ${days} ${days === 1 ? "day" : "days"} in 10.`;
}

function Detail({ it }: { it: ForecastItem }) {
  const photo = itemPhoto(it.item_name, it.item_id);
  const fewer = it.habit_make - it.recommended_make;
  const leftDiff = Math.round((it.habit_expected_leftover - it.expected_leftover) * 10) / 10;
  const out = Math.round(it.chance_sell_out * 100);
  const habitOut = Math.round(it.habit_chance_sell_out * 100);
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={styles.sheetPhoto} src={photo.path} alt={altFor(photo)} loading="lazy" />
      <div className={styles.sheetMake}>
        <span className={styles.makeLabel}>Make</span>
        <span className={styles.makeNum}>{it.recommended_make}</span>
        <Chip c={it.confidence} />
      </div>
      <p className="muted" style={{ marginTop: 0 }}>
        {CONF[it.confidence].help} {plural(it.history_days, "day")} of sales.
      </p>

      <dl className={styles.facts}>
        <div className={styles.fact}>
          <dt>Typical range of sales</dt>
          <dd><b>{it.low_10} to {it.high_90}</b>, most likely about {Math.round(it.forecast_median)}.</dd>
        </div>
        <div className={styles.fact}>
          <dt>Chance of selling out</dt>
          <dd><b>{out}%</b>. {chanceWords(out)}</dd>
        </div>
        <div className={styles.fact}>
          <dt>Expected leftover</dt>
          <dd><b>{it.expected_leftover}</b> {it.expected_leftover === 1 ? "item" : "items"} on an average day.</dd>
        </div>
      </dl>

      <h3 style={{ marginBottom: 0, fontSize: "1rem" }}>Compared with last week plus 15%</h3>
      <div className={styles.compare}>
        <span className={styles.head} />
        <span className={styles.head}>This plan</span>
        <span className={styles.head}>Habit</span>
        <span>Items made</span><span>{it.recommended_make}</span><span>{it.habit_make}</span>
        <span>Expected leftover</span><span>{it.expected_leftover}</span><span>{it.habit_expected_leftover}</span>
        <span>Chance of selling out</span><span>{out}%</span><span>{habitOut}%</span>
      </div>
      <p style={{ marginTop: 0 }}>
        {fewer > 0
          ? `This plan makes ${plural(fewer, "item")} fewer and leaves about ${Math.max(0, leftDiff)} fewer over.`
          : fewer < 0
            ? `This plan makes ${plural(-fewer, "item")} more, to avoid running out.`
            : "This plan makes the same amount as the habit."}
      </p>
      <p className={styles.foot}>The range covers 8 days out of 10.</p>
    </>
  );
}

function ForecastView({ storeId }: { storeId: number }) {
  const [date, setDate] = useState<string | undefined>(undefined);
  const { data, error, loading, reload } = useAsync(() => api.forecast.get(storeId, { date }), [storeId, date]);
  const [lastSale, setLastSale] = useState<string | null>(null);
  const [open, setOpen] = useState<ForecastItem | null>(null);
  const seen = useRef<string | null>(null);
  const toast = useToast();
  const close = useCallback(() => setOpen(null), []);

  // Poll the feed status; reload the forecast when a newer sale has arrived.
  useEffect(() => {
    let stop = false;
    const check = () =>
      api.feed
        .status()
        .then((s) => {
          if (stop) return;
          setLastSale(s.last_sale_at);
          if (seen.current !== null && s.last_sale_at && s.last_sale_at !== seen.current) {
            toast.show("New sales came in. Forecast updated.", { tone: "success" });
            reload();
          }
          seen.current = s.last_sale_at;
        })
        .catch(() => undefined);
    check();
    const id = window.setInterval(check, POLL_MS);
    return () => {
      stop = true;
      window.clearInterval(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reload]);

  if (error && !data) return <ErrorMessage message={error} onRetry={reload} />;
  if (!data) {
    return (
      <div role="status" aria-label="Loading forecast" style={{ display: "grid", gap: 16 }}>
        <Skeleton height={64} radius={22} />
        <Skeleton height={160} radius={22} />
        <Skeleton height={220} radius={22} />
      </div>
    );
  }

  const first = addDays(data.last_sale_date, 1);
  const days = Array.from({ length: 7 }, (_, i) => addDays(first, i));
  const totalMake = data.items.reduce((a, i) => a + i.recommended_make, 0);
  const totalLeft = Math.round(data.items.reduce((a, i) => a + i.expected_leftover, 0));
  const habitMake = data.items.reduce((a, i) => a + i.habit_make, 0);
  const isFirst = data.date === first;
  const diff = habitMake - totalMake;

  return (
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: "var(--sp-5)" }}>
      <div>
        <div className={styles.days} role="group" aria-label="Pick a day">
          {days.map((d) => (
            <button key={d} type="button" className={styles.day} aria-pressed={data.date === d} aria-label={longDate(d)} onClick={() => setDate(d)}>
              <small>{weekday(d)}</small>
              <strong>{dayNum(d)}</strong>
            </button>
          ))}
        </div>
      </div>

      {error && <ErrorMessage message={error} onRetry={reload} />}

      <Card tone="soft">
        <div className={styles.summary}>
          <h2>{isFirst ? `Tomorrow, ${longDate(data.date)}` : longDate(data.date)}</h2>
          {data.items.length === 0 ? (
            <p className={styles.big}>No items to plan for this day.</p>
          ) : (
            <>
              <p className={styles.big}>
                Make about <em>{totalMake}</em> {totalMake === 1 ? "item" : "items"}
              </p>
              <div className={styles.pair}>
                <div><b>{totalLeft}</b><span>expected leftovers</span></div>
                <div>
                  <b>{diff > 0 ? `${diff} fewer` : diff < 0 ? `${-diff} more` : "Same"}</b>
                  <span>than last week plus 15%</span>
                </div>
              </div>
              <p>Covers about {Math.round(data.service * 100)} in every 100 customers, from {plural(data.history_days, "day")} of sales.</p>
            </>
          )}
        </div>
      </Card>

      {data.items.length === 0 ? (
        <EmptyState title="Nothing to forecast yet" action={<Button href="/store/upload">Upload sales</Button>} />
      ) : (
        <ul className={`${styles.grid} ${loading ? styles.dim : ""}`} aria-busy={loading}>
          {data.items.map((it) => {
            const photo = itemPhoto(it.item_name, it.item_id);
            return (
              <li key={`${data.date}-${it.item_id}`}>
                <button type="button" className={styles.item} onClick={() => setOpen(it)} aria-label={`${it.item_name}: make ${it.recommended_make}. Show details`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className={styles.photo} src={photo.path} alt="" loading="lazy" />
                  <span className={styles.itemBody}>
                    <span className={styles.itemTop}>
                      <h3>{it.item_name}</h3>
                      <Chip c={it.confidence} />
                    </span>
                    <span className={styles.makeRow}>
                      <span className={styles.makeLabel}>Make</span>
                      <span className={styles.makeNum}>{it.recommended_make}</span>
                      <span className={styles.more}>Details</span>
                    </span>
                    <RangeBar it={it} />
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {lastSale && <p className={styles.foot}>Latest sale at {formatTime(lastSale)}.</p>}

      <BottomSheet open={open !== null} onClose={close} title={open?.item_name ?? ""}>
        <div data-role="store">
          {open && <Detail it={open} />}
          <div style={{ display: "flex", justifyContent: "center" }}><Button variant="secondary" onClick={close}>Close</Button></div>
        </div>
      </BottomSheet>
    </div>
  );
}

export default function ForecastPage() {
  return (
    <ConnectedOnly title="Forecast">
      {(storeId) => <ForecastView storeId={storeId} />}
    </ConnectedOnly>
  );
}
