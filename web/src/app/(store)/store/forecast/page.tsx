"use client";

import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { ErrorMessage } from "@/components/ui";
import { formatDate, formatTime } from "@/lib/format";
import type { Confidence, ForecastItem } from "@/lib/types";
import { ConnectedOnly, Demo, styles } from "./_shared/Connected";
import { useAsync } from "./_shared/useAsync";

const POLL_MS = 15000;

const CONF: Record<Confidence, { label: string; tone: string }> = {
  high: { label: "High", tone: "good" },
  medium: { label: "Medium", tone: "info" },
  low: { label: "Low", tone: "warn" },
  "cold start": { label: "Cold start", tone: "muted" },
};

function addDays(date: string, n: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function Num({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <Demo />
    </>
  );
}

function ForecastView({ storeId }: { storeId: number }) {
  const [date, setDate] = useState<string | undefined>(undefined);
  const { data, error, loading, reload } = useAsync(() => api.forecast.get(storeId, { date }), [storeId, date]);
  const [lastSale, setLastSale] = useState<string | null>(null);
  const [updated, setUpdated] = useState(false);
  const seen = useRef<string | null>(null);

  // Poll the feed status; reload the table when a newer sale has arrived.
  useEffect(() => {
    let stop = false;
    const check = () =>
      api.feed
        .status()
        .then((s) => {
          if (stop) return;
          setLastSale(s.last_sale_at);
          if (seen.current !== null && s.last_sale_at && s.last_sale_at !== seen.current) {
            setUpdated(true);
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
  }, [reload]);

  const min = data ? addDays(data.last_sale_date, 1) : undefined;
  const max = data ? addDays(data.last_sale_date, 7) : undefined;

  return (
    <div className={styles.stack}>
      <p className={styles.live} role="status">
        <span className={styles.dot} aria-hidden="true" />
        {lastSale ? (
          <>
            Last sale received {formatDate(lastSale)}, {formatTime(lastSale)}. Checks every {POLL_MS / 1000} seconds.
            {updated && " Table updated with new sales."}
          </>
        ) : (
          "No sale received yet."
        )}
        <Demo />
      </p>

      <div className={styles.row}>
        <div>
          <label htmlFor="fc-date">Forecast for</label>
          <input
            id="fc-date"
            type="date"
            style={{ width: "auto" }}
            value={date ?? data?.date ?? ""}
            min={min}
            max={max}
            onChange={(e) => e.target.value && setDate(e.target.value)}
          />
        </div>
        <p className="muted" style={{ margin: 0 }}>
          Tomorrow and up to 7 days after the last sale.
        </p>
      </div>

      {error && <ErrorMessage message={error} onRetry={reload} />}
      {loading && !data && <p className="muted" role="status">Loading forecast...</p>}

      {data && (
        <>
          <p className="muted" style={{ margin: 0 }}>
            Based on {data.history_days} days of sales, planned to cover about {Math.round(data.service * 100)}% of demand. Data label: {data.data_label}.
          </p>
          <div className={styles.scroll} tabIndex={0} role="region" aria-label="Forecast table, scrolls sideways">
            <table className={styles.table}>
              <caption className="sr-only">Forecast for {data.date}, one row per item</caption>
              <thead>
                <tr>
                  <th scope="col">Item</th>
                  <th scope="col">Expected sales</th>
                  <th scope="col">Range (low to high)</th>
                  <th scope="col">Make</th>
                  <th scope="col">Expected leftover</th>
                  <th scope="col">Chance of selling out</th>
                  <th scope="col">Confidence</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((it: ForecastItem) => (
                  <tr key={it.item_id}>
                    <th scope="row" style={{ textAlign: "left" }}>{it.item_name}</th>
                    <td><Num>{it.forecast_median}</Num></td>
                    <td><Num>{it.low_10} to {it.high_90}</Num></td>
                    <td><strong>{it.recommended_make}</strong><Demo /></td>
                    <td><Num>{it.expected_leftover}</Num></td>
                    <td><Num>{Math.round(it.chance_sell_out * 100)}%</Num></td>
                    <td><span className={`chip chip-${CONF[it.confidence].tone}`}>{CONF[it.confidence].label}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className={styles.note}>
            The range is an 80% band: the model expects sales to land between low and high on 8 days out of 10. It is a forecast, not a promise.
            Low and cold start confidence means little sales history, so treat those rows as rough. Compared with an assumed habit
            (same weekday last week x 1.15), this plan makes {data.items.reduce((a, i) => a + i.habit_make, 0)} units instead of {data.items.reduce((a, i) => a + i.recommended_make, 0)}.
            All numbers are demo data.
          </div>
        </>
      )}
    </div>
  );
}

export default function ForecastPage() {
  return <ConnectedOnly title="Forecast">{(storeId) => <ForecastView storeId={storeId} />}</ConnectedOnly>;
}
