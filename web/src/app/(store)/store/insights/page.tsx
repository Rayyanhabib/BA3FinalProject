"use client";

import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { Card, ErrorMessage, Skeleton } from "@/components/ui";
import type { Backtest } from "@/lib/types";
import { ConnectedOnly } from "../forecast/_shared/Connected";
import { dayMonth, plural, weekday } from "../forecast/_shared/helpers";
import { useAsync } from "../forecast/_shared/useAsync";
import styles from "./insights.module.css";

type Daily = Backtest["daily"];

const SERIES = [
  { key: "actual_sales", label: "What you sold", color: "var(--ink)", dash: undefined, width: 3 },
  { key: "model_make", label: "The model's plan", color: "var(--accent)", dash: undefined, width: 3 },
  { key: "habit_make", label: "Assumed habit", color: "var(--blue-700)", dash: "6 5", width: 2.5 },
] as const;

const H = 220;
const PAD = { l: 36, r: 12, t: 12, b: 28 };

function avg(xs: number[]): number {
  return xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : 0;
}

function Chart({ daily }: { daily: Daily }) {
  const [sel, setSel] = useState(daily.length - 1);
  const [W, setW] = useState(360);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const read = () => setW(Math.max(260, Math.round(el.clientWidth)));
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const idx = Math.min(sel, daily.length - 1);
  const max = Math.max(1, ...daily.flatMap((d) => [d.actual_sales, d.model_make, d.habit_make]));
  const x = (i: number) => PAD.l + (daily.length > 1 ? (i / (daily.length - 1)) * (W - PAD.l - PAD.r) : (W - PAD.l - PAD.r) / 2);
  const y = (v: number) => H - PAD.b - (v / max) * (H - PAD.t - PAD.b);
  const cur = daily[idx];

  function pick(e: React.PointerEvent<SVGSVGElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    const i = Math.round(((px - PAD.l) / (W - PAD.l - PAD.r)) * (daily.length - 1));
    setSel(Math.max(0, Math.min(daily.length - 1, i)));
  }

  return (
    <>
      <ul className={styles.legend}>
        {SERIES.map((s) => (
          <li key={s.key}>
            <span className={styles.sw} style={{ borderTopColor: s.color, borderTopStyle: s.dash ? "dashed" : "solid" }} />
            {s.label}
          </li>
        ))}
      </ul>
      <p className={styles.readout} aria-live="polite">
        <b>{weekday(cur.date)} {dayMonth(cur.date)}</b>
        <span>Sold <b>{cur.actual_sales}</b></span>
        <span>Plan <b>{cur.model_make}</b></span>
        <span>Habit <b>{cur.habit_make}</b></span>
      </p>
      <div ref={box}>
      <svg
        className={styles.chart}
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label="Line chart of what you sold, the model's plan and the assumed habit over the last 28 days. The table below has the same numbers."
        onPointerDown={pick}
        onPointerMove={(e) => e.buttons > 0 || e.pointerType === "mouse" ? pick(e) : undefined}
      >
        {[0, 0.5, 1].map((t) => (
          <g key={t}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(max * t)} y2={y(max * t)} style={{ stroke: "var(--line)" }} strokeWidth="1" />
            <text x={PAD.l - 6} y={y(max * t) + 5} fontSize="13" textAnchor="end" style={{ fill: "var(--muted)" }}>{Math.round(max * t)}</text>
          </g>
        ))}
        {daily.length > 0 && (
          <>
            <text x={PAD.l} y={H - 6} fontSize="13" style={{ fill: "var(--muted)" }}>{dayMonth(daily[0].date)}</text>
            {daily.length > 1 && <text x={W - PAD.r} y={H - 6} fontSize="13" textAnchor="end" style={{ fill: "var(--muted)" }}>{dayMonth(daily[daily.length - 1].date)}</text>}
          </>
        )}
        <line x1={x(idx)} x2={x(idx)} y1={PAD.t} y2={H - PAD.b} style={{ stroke: "var(--line-strong)" }} strokeWidth="1.5" strokeDasharray="3 3" />
        {SERIES.map((s) => (
          <g key={s.key}>
            {daily.length > 1 && (
              <polyline fill="none" style={{ stroke: s.color }} strokeWidth={s.width} strokeDasharray={s.dash} strokeLinejoin="round" strokeLinecap="round" points={daily.map((d, i) => `${x(i)},${y(d[s.key])}`).join(" ")} />
            )}
            <circle cx={x(idx)} cy={y(cur[s.key])} r="5" style={{ fill: s.color }} stroke="#fff" strokeWidth="2" />
          </g>
        ))}
      </svg>
      </div>
      <p className={styles.chartHint}>Tap or slide across the chart to see a day.</p>
    </>
  );
}

function takeaways(b: Backtest): string[] {
  const d = b.daily;
  const sold = avg(d.map((x) => x.actual_sales));
  const plan = avg(d.map((x) => x.model_make));
  const habit = avg(d.map((x) => x.habit_make));
  const out = [`On a typical day you sold about ${sold}. The model would have planned about ${plan}, and the assumed habit about ${habit}.`];
  const w = Math.round((b.assumed_habit.waste_pct - b.model.waste_pct) * 10) / 10;
  out.push(
    w > 0
      ? `In this simulation, the model plan wastes ${w} points less than the habit (${b.model.waste_pct}% against ${b.assumed_habit.waste_pct}%).`
      : w < 0
        ? `In this simulation, the model plan wastes ${-w} points more than the habit (${b.model.waste_pct}% against ${b.assumed_habit.waste_pct}%).`
        : `In this simulation, the model plan and the habit waste about the same (${b.model.waste_pct}%).`,
  );
  const m = Math.round((b.model.missed_pct - b.assumed_habit.missed_pct) * 10) / 10;
  out.push(
    m > 0.2
      ? `It misses ${m} points more sales (${b.model.missed_pct}% against ${b.assumed_habit.missed_pct}%), so cutting waste has a small cost.`
      : m < -0.2
        ? `It also misses ${-m} points fewer sales (${b.model.missed_pct}% against ${b.assumed_habit.missed_pct}%).`
        : `Missed sales are about the same for both (${b.model.missed_pct}%).`,
  );
  return out;
}

function BacktestCard({ storeId }: { storeId: number }) {
  const bt = useAsync(() => api.forecast.backtest(storeId), [storeId]);
  const b = bt.data;
  return (
    <Card title="Last 28 days: sales and plans">
      {bt.error && !b && <ErrorMessage message={bt.error} onRetry={bt.reload} />}
      {bt.loading && !b && (
        <div role="status" aria-label="Loading chart" style={{ display: "grid", gap: 12 }}>
          <Skeleton height={44} radius={12} />
          <Skeleton height={220} radius={16} />
          <Skeleton lines={3} />
        </div>
      )}
      {b && b.daily.length === 0 && <p className="muted">There are no days to show yet. Upload your sales to see this chart.</p>}
      {b && b.daily.length > 0 && (
        <>
          <ul className={styles.takeaways}>
            {takeaways(b).map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          <div style={{ height: "var(--sp-4)" }} />
          <Chart daily={b.daily} />

          <p className={styles.statGroup}>Simulated waste and missed sales</p>
          <div className={styles.stats}>
            <div className={`${styles.stat} ${b.model.waste_pct <= b.assumed_habit.waste_pct ? styles.best : ""}`}><span>Waste, model plan</span><strong>{b.model.waste_pct}%</strong></div>
            <div className={styles.stat}><span>Waste, habit</span><strong>{b.assumed_habit.waste_pct}%</strong></div>
            <div className={styles.stat}><span>Missed sales, model plan</span><strong>{b.model.missed_pct}%</strong></div>
            <div className={styles.stat}><span>Missed sales, habit</span><strong>{b.assumed_habit.missed_pct}%</strong></div>
          </div>
          <p className={styles.fine}>
            These figures are simulated against an assumed habit: the same weekday last week, plus 15%. They are not measured records from a real shop. {b.waste_note}
          </p>

          <details className={styles.details}>
            <summary>Show the numbers as a table</summary>
            <table className={styles.table}>
              <caption className="sr-only">Daily sales, model plan and assumed habit</caption>
              <thead>
                <tr><th scope="col">Day</th><th scope="col">Sold</th><th scope="col">Plan</th><th scope="col">Habit</th></tr>
              </thead>
              <tbody>
                {b.daily.map((d) => (
                  <tr key={d.date}>
                    <th scope="row">{weekday(d.date)} {dayMonth(d.date)}</th>
                    <td>{d.actual_sales}</td>
                    <td>{d.model_make}</td>
                    <td>{d.habit_make}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className={styles.fine}>Days when an item sold out are left out, because the real demand is unknown. {plural(b.usable_rows, "row")} were usable.</p>
          </details>
        </>
      )}
    </Card>
  );
}

function AcceptCard() {
  const st = useAsync(() => api.suggestions.stats(), []);
  const s = st.data?.last_28_days;
  const kept = s ? s.approved + s.edited : 0;
  const rate = s && s.suggested > 0 ? Math.round((kept / s.suggested) * 100) : null;
  return (
    <Card title="Your answers to suggestions">
      {st.error && !s && <ErrorMessage message={st.error} onRetry={st.reload} />}
      {st.loading && !s && <Skeleton lines={3} />}
      {s && (
        <>
          <p className={styles.lead}>
            {rate === null
              ? "There were no suggestions in the last 28 days."
              : `You said yes to ${rate} of every 100 suggestions (${kept} of ${s.suggested}) in the last 28 days.`}
          </p>
          {s.suggested > 0 && (
            <>
              <div className={styles.split} role="img" aria-label={`${s.approved} approved, ${s.edited} edited, ${s.skipped} skipped`}>
                <span style={{ width: `${(s.approved / s.suggested) * 100}%`, background: "var(--accent)" }} />
                <span style={{ width: `${(s.edited / s.suggested) * 100}%`, background: "var(--accent-bright)" }} />
                <span style={{ width: `${(s.skipped / s.suggested) * 100}%`, background: "var(--line-strong)" }} />
              </div>
              <ul className={styles.keys}>
                <li><b>{s.approved}</b><i style={{ background: "var(--accent)" }} />Approved</li>
                <li><b>{s.edited}</b><i style={{ background: "var(--accent-bright)" }} />Edited</li>
                <li><b>{s.skipped}</b><i style={{ background: "var(--line-strong)" }} />Skipped</li>
              </ul>
            </>
          )}
          <p className={styles.fine}>Approved and edited both count as a yes.</p>
        </>
      )}
    </Card>
  );
}

function AccuracyCard() {
  const rs = useAsync(() => api.forecast.results(), []);
  const r = rs.data;
  return (
    <Card title="How accurate is the model?">
      {rs.error && !r && <ErrorMessage message={rs.error} onRetry={rs.reload} />}
      {rs.loading && !r && <Skeleton lines={4} />}
      {r && (
        <>
          <p className={styles.lead}>
            We tested the model on three public datasets from other countries. Here is how much smaller its average mistake was than a simple rule: {r.baseline}.
          </p>
          <ul className={styles.sets}>
            {r.datasets.map((d) => {
              const better = d.mae_change_pct < 0;
              return (
                <li key={d.name} className={styles.set}>
                  <h3>{d.name}</h3>
                  <small>{d.market}, counted in {d.unit}</small>
                  <b>{Math.abs(Math.round(d.mae_change_pct))}% {better ? "smaller" : "larger"}</b>
                  <p>average mistake than {r.baseline}</p>
                </li>
              );
            })}
          </ul>
          <p style={{ margin: 0 }}>
            <strong>Vietnamese accuracy is not proven.</strong> Each dataset has its own units, so do not compare the three with each other. Dominick&apos;s is counted in US dollars, not items.
          </p>
          <ul className={styles.notes}>
            {r.notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}

function Insights({ storeId }: { storeId: number }) {
  return (
    <div className={`${styles.stack} stagger`}>
      <BacktestCard storeId={storeId} />
      <AcceptCard />
      <AccuracyCard />
    </div>
  );
}

export default function InsightsPage() {
  return (
    <ConnectedOnly title="Insights" subtitle="See how the plans did, in plain numbers.">
      {(storeId) => <Insights storeId={storeId} />}
    </ConnectedOnly>
  );
}
