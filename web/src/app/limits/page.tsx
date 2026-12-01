import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { Icon } from "@/components/icons";
import styles from "./limits.module.css";

export const metadata: Metadata = { title: "Limits and honesty" };

const RESULTS = [
  { dataset: "FreshRetailNet-50K", place: "China", model: "Ensemble (LightGBM + HGB + RF)", change: "-21.7%", unit: "normalized units" },
  { dataset: "Favorita", place: "Ecuador", model: "LightGBM (median)", change: "-25.9%", unit: "units (some by weight)" },
  { dataset: "Dominick's Finer Foods", place: "United States (Chicago)", model: "LightGBM (mean)", change: "-38.8%", unit: "US dollars per day" },
];

export default function LimitsPage() {
  return (
    <div className="auth-shell">
      <header className="auth-top">
        <Logo />
      </header>
      <main id="main" className={`landing ${styles.wrap}`} tabIndex={-1}>
        <div className={styles.intro}>
          <h1>Limits and honesty</h1>
          <p className="lead">
            This is a student prototype. Here is what is real, what is demo, what is not proven and what is not built.
          </p>
          <ul className={styles.legend} aria-label="Colors on this page">
            <li className={styles.legendReal}>Real</li>
            <li className={styles.legendMade}>Made up</li>
            <li className={styles.legendUnproven}>Not proven</li>
            <li className={styles.legendNot}>Not built</li>
          </ul>
        </div>

        <div className={`${styles.grid} stagger`}>
          <section className={`${styles.tile} ${styles.real}`}>
            <div className={styles.tileHead}>
              <span className={styles.badge} aria-hidden="true">
                <Icon name="check" />
              </span>
              <h2>What is real</h2>
            </div>
            <ul>
              <li>The forecast comes from an actual model, not a made-up number.</li>
              <li>
                The model was tested on three public datasets: FreshRetailNet-50K (China), Favorita (Ecuador) and Dominick&apos;s
                Finer Foods (United States). Each dataset was trained and tested separately.
              </li>
            </ul>
          </section>

          <section className={`${styles.tile} ${styles.made}`}>
            <div className={styles.tileHead}>
              <span className={styles.badge} aria-hidden="true">
                <Icon name="tag" />
              </span>
              <h2>What is demo</h2>
            </div>
            <ul>
              <li>All stores, items, sales, listings, orders, reviews and donations in this app are made up.</li>
              <li>Payment is a demo. No money moves and no card is charged.</li>
              <li>The register feed (connected mode) is a prototype, not a link to a real register.</li>
            </ul>
          </section>

          <section className={`${styles.tile} ${styles.results} ${styles.wide}`}>
            <div className={styles.tileHead}>
              <span className={styles.badge} aria-hidden="true" style={{ background: "var(--page)", color: "var(--ink)" }}>
                <Icon name="chart" />
              </span>
              <h2>Test results (the &quot;quick&quot; profile)</h2>
            </div>
            <p>
              Each tile shows the best model on that dataset and how much smaller its average error (MAE) is than the habit of
              repeating the same day last week. Lower error is better. Units differ, so compare models within one dataset, not
              across datasets.
            </p>
            <ul className={styles.resultList} aria-label="Best model on each public dataset compared with same day last week">
              {RESULTS.map((r) => (
                <li key={r.dataset} className={styles.result}>
                  <p className={styles.resultDataset}>
                    {r.dataset} <span className="muted">({r.place})</span>
                  </p>
                  <span className={styles.resultNum}>{r.change}</span>
                  <span className={styles.resultSub}>MAE vs same day last week</span>
                  <span className={styles.resultMeta}>Best model: {r.model}</span>
                  <span className={styles.resultMeta}>Unit: {r.unit}</span>
                </li>
              ))}
            </ul>
            <p className={styles.source}>Source: the team&apos;s benchmark report. Dominick&apos;s results are in US dollars.</p>
          </section>

          <section className={`${styles.tile} ${styles.unproven} ${styles.wide}`}>
            <div className={styles.tileHead}>
              <span className={styles.badge} aria-hidden="true">
                <Icon name="clock" />
              </span>
              <h2>What is not proven</h2>
            </div>
            <ul>
              <li>
                <strong>Vietnamese accuracy is not proven.</strong> It needs local store data, which a pilot in Ho Chi Minh City
                would collect.
              </li>
              <li>
                <strong>No transfer test was run.</strong> The model was never trained on one country and tested on another.
              </li>
              <li>
                Waste and missed-sales figures are simulated against an assumed habit (last week x 1.15), because public data has
                sales but no production records. They are estimates, not measurements.
              </li>
              <li>Dominick&apos;s results are in US dollars and come from 1988 to 1997 store data.</li>
            </ul>
          </section>

          <section className={`${styles.tile} ${styles.notbuilt}`}>
            <div className={styles.tileHead}>
              <span className={styles.badge} aria-hidden="true">
                <Icon name="settings" />
              </span>
              <h2>What is not built</h2>
            </div>
            <ul>
              <li>Real logins with email (demo accounts only)</li>
              <li>Real payments</li>
                <li>Live maps</li>
              <li>Delivery</li>
            </ul>
          </section>

          <section className={`${styles.tile} ${styles.safety}`}>
            <div className={styles.tileHead}>
              <span className={styles.badge} aria-hidden="true">
                <Icon name="gift" />
              </span>
              <h2>Food safety</h2>
            </div>
            <p>Food safety remains the responsibility of the store and the charity. This app does not check it for them.</p>
          </section>
        </div>

        <p className={`muted ${styles.back}`}>
          <Link href="/">Back to the start page</Link>
        </p>
      </main>
    </div>
  );
}
