"use client";

import { api } from "@/lib/api";
import { Card, ErrorMessage } from "@/components/ui";
import { formatDate } from "@/lib/format";
import type { Backtest } from "@/lib/types";
import { ConnectedOnly, Demo, styles } from "../forecast/_shared/Connected";
import { useAsync } from "../forecast/_shared/useAsync";

const SERIES = [
  { key: "actual_sales", label: "Actual sales", color: "#12392b", dash: undefined },
  { key: "model_make", label: "Model plan", color: "#1b4f8a", dash: undefined },
  { key: "habit_make", label: "Assumed habit", color: "#a05a00", dash: "5 4" },
] as const;

function Chart({ daily }: { daily: Backtest["daily"] }) {
  const W = 640;
  const H = 220;
  const pad = { l: 36, r: 12, t: 10, b: 24 };
  const max = Math.max(1, ...daily.flatMap((d) => [d.actual_sales, d.model_make, d.habit_make]));
  const x = (i: number) => pad.l + (daily.length > 1 ? (i / (daily.length - 1)) * (W - pad.l - pad.r) : (W - pad.l - pad.r) / 2);
  const y = (v: number) => H - pad.b - (v / max) * (H - pad.t - pad.b);
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label="Line chart of actual sales, model plan and assumed habit over the last 28 days. The table below has the same numbers."
      width="100%"
    >
      <line x1={pad.l} y1={y(0)} x2={W - pad.r} y2={y(0)} stroke="#d9ded9" />
      <line x1={pad.l} y1={y(max)} x2={W - pad.r} y2={y(max)} stroke="#d9ded9" strokeDasharray="2 3" />
      <text x={4} y={y(max) + 4} fontSize="11" fill="#55605a">{max}</text>
      <text x={4} y={y(0) + 4} fontSize="11" fill="#55605a">0</text>
      {daily.length > 0 && (
        <>
          <text x={pad.l} y={H - 6} fontSize="11" fill="#55605a">{formatDate(daily[0].date)}</text>
          <text x={W - pad.r} y={H - 6} fontSize="11" fill="#55605a" textAnchor="end">{formatDate(daily[daily.length - 1].date)}</text>
        </>
      )}
      {SERIES.map((s) => (
        <g key={s.key}>
          <polyline fill="none" stroke={s.color} strokeWidth="2.5" strokeDasharray={s.dash} points={daily.map((d, i) => `${x(i)},${y(d[s.key])}`).join(" ")} />
          {daily.length === 1 && <circle cx={x(0)} cy={y(daily[0][s.key])} r="4" fill={s.color} />}
        </g>
      ))}
    </svg>
  );
}

function Insights({ storeId }: { storeId: number }) {
  const bt = useAsync(() => api.forecast.backtest(storeId), [storeId]);
  const st = useAsync(() => api.suggestions.stats(), []);
  const rs = useAsync(() => api.forecast.results(), []);

  const s = st.data?.last_28_days;
  const acceptRate = s && s.suggested > 0 ? Math.round(((s.approved + s.edited) / s.suggested) * 100) : null;

  return (
    <div className={styles.stack}>
      <Card title="Forecast against actual, last 28 days">
        {bt.error && <ErrorMessage message={bt.error} onRetry={bt.reload} />}
        {bt.loading && !bt.data && <p className="muted" role="status">Loading...</p>}
        {bt.data && (
          <>
            <div className={styles.legend} aria-hidden="true">
              {SERIES.map((x) => (
                <span key={x.key}>
                  <span className={styles.sw} style={{ borderColor: x.color, borderTopStyle: x.dash ? "dashed" : "solid" }} />
                  {x.label}
                </span>
              ))}
            </div>
            <Chart daily={bt.data.daily} />
            <div className={styles.stat}>
              <div>
                <span className="muted">Waste, model plan</span>
                <strong>{bt.data.model.waste_pct}%<Demo /></strong>
              </div>
              <div>
                <span className="muted">Waste, assumed habit</span>
                <strong>{bt.data.assumed_habit.waste_pct}%<Demo /></strong>
              </div>
              <div>
                <span className="muted">Missed sales, model plan</span>
                <strong>{bt.data.model.missed_pct}%<Demo /></strong>
              </div>
              <div>
                <span className="muted">Missed sales, assumed habit</span>
                <strong>{bt.data.assumed_habit.missed_pct}%<Demo /></strong>
              </div>
            </div>
            <p className={styles.note} style={{ marginTop: ".75rem" }}>
              These waste and missed-sales figures are simulated against an assumed habit (last week x 1.15). They are not measured production records. {bt.data.waste_note}
            </p>
            <details style={{ marginTop: ".75rem" }}>
              <summary>Show the numbers as a table</summary>
              <div className={styles.scroll} tabIndex={0} role="region" aria-label="Daily numbers, scrolls sideways">
                <table className={styles.table} style={{ minWidth: 420 }}>
                  <thead>
                    <tr>
                      <th scope="col">Date</th>
                      <th scope="col">Actual sales</th>
                      <th scope="col">Model plan</th>
                      <th scope="col">Assumed habit</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bt.data.daily.map((d) => (
                      <tr key={d.date}>
                        <th scope="row" style={{ textAlign: "left" }}>{formatDate(d.date)}</th>
                        <td>{d.actual_sales}</td>
                        <td>{d.model_make}</td>
                        <td>{d.habit_make}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="muted">Days when an item sold out are skipped, because true demand is unknown. {bt.data.usable_rows} usable rows. Demo data.</p>
            </details>
          </>
        )}
      </Card>

      <Card title="Suggestion accept rate, last 28 days">
        {st.error && <ErrorMessage message={st.error} onRetry={st.reload} />}
        {s && (
          <>
            <div className={styles.stat}>
              <div><span className="muted">Suggested</span><strong>{s.suggested}<Demo /></strong></div>
              <div><span className="muted">Approved</span><strong>{s.approved}<Demo /></strong></div>
              <div><span className="muted">Edited</span><strong>{s.edited}<Demo /></strong></div>
              <div><span className="muted">Skipped</span><strong>{s.skipped}<Demo /></strong></div>
              <div><span className="muted">Accept rate</span><strong>{acceptRate === null ? "n/a" : `${acceptRate}%`}<Demo /></strong></div>
            </div>
            <p className="muted">Accept rate counts approved and edited suggestions.</p>
          </>
        )}
      </Card>

      <Card title="Model accuracy">
        {rs.error && <ErrorMessage message={rs.error} onRetry={rs.reload} />}
        {rs.data && (
          <>
            <p>
              Tested on three public datasets; Vietnamese accuracy is not proven. Each dataset has its own units, so the rows below are not comparable with each other.
            </p>
            <div className={styles.scroll} tabIndex={0} role="region" aria-label="Accuracy by dataset, scrolls sideways">
              <table className={styles.table} style={{ minWidth: 520 }}>
                <thead>
                  <tr>
                    <th scope="col">Dataset</th>
                    <th scope="col">Market</th>
                    <th scope="col">Unit</th>
                    <th scope="col">Error vs {rs.data.baseline}</th>
                  </tr>
                </thead>
                <tbody>
                  {rs.data.datasets.map((d) => (
                    <tr key={d.name}>
                      <th scope="row" style={{ textAlign: "left" }}>{d.name}</th>
                      <td style={{ textAlign: "left" }}>{d.market}</td>
                      <td style={{ textAlign: "left" }}>{d.unit}</td>
                      <td>{d.mae_change_pct}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="muted">Dominick&apos;s results are in US dollars, not units. A negative number means a smaller average error than {rs.data.baseline}.</p>
            <ul className="muted">
              {rs.data.notes.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          </>
        )}
      </Card>
    </div>
  );
}

export default function InsightsPage() {
  return <ConnectedOnly title="Insights">{(storeId) => <Insights storeId={storeId} />}</ConnectedOnly>;
}
