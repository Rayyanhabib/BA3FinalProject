import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { Star } from "@/components/ui/Star";
import styles from "./limits.module.css";

export const metadata: Metadata = { title: "Limits" };

const RESULTS = [
  { dataset: "FreshRetailNet-50K", place: "China", change: "-21.7%" },
  { dataset: "Favorita", place: "Ecuador", change: "-25.9%" },
  { dataset: "Dominick's Finer Foods", place: "Chicago, US", change: "-38.8%" },
];

export default function LimitsPage() {
  return (
    <div className="auth-shell">
      <header className="auth-top">
        <Logo />
      </header>
      <main id="main" className={styles.wrap} tabIndex={-1}>
        <div className={styles.intro}>
          <h1>Good to know</h1>
          <p className={styles.lead}>Our forecasts are helpful, not perfect. Here is what we know and what we do not yet.</p>
        </div>

        <div className={styles.stack}>
          <section className={`card ${styles.tile}`}>
            <h2>How the forecast works</h2>
            <p>
              A model learns from public sales data from other places and predicts how much a store will sell. It suggests
              how many items to list, and you decide.
            </p>
          </section>

          <section className={`card ${styles.tile}`} data-role="store">
            <h2>Not measured in Indiana yet</h2>
            <p>
              We have not tested the forecast with Indiana stores, so we cannot say how accurate it is here. Local store
              data will tell us.
            </p>
          </section>

          <section className={`card ${styles.tile}`}>
            <h2>Tests on public data</h2>
            <p>
              On each dataset, the best model made smaller errors than repeating the same day last week.
            </p>
            <ul className={styles.results}>
              {RESULTS.map((r) => (
                <li key={r.dataset} className={styles.result}>
                  <span className={styles.num}>{r.change}</span>
                  <span>
                    {r.dataset} <span className="muted">({r.place})</span>
                  </span>
                </li>
              ))}
            </ul>
            <p className={styles.small}>Average error against the same day last week. Compare within one dataset only.</p>
          </section>

          <section className={`card ${styles.tile}`} data-role="charity">
            <h2>Food safety</h2>
            <p>Stores and charities are responsible for food safety. This app does not check it for them.</p>
          </section>
        </div>

        <div className={styles.back}>
          <Star kind="burst8" color="var(--role-2)" size={28} />
          <Link href="/">Back to start</Link>
        </div>
      </main>
    </div>
  );
}
