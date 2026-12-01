import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { Card } from "@/components/ui";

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
      <main id="main" className="landing" tabIndex={-1}>
        <h1>Limits and honesty</h1>
        <p className="lead">
          This is a student prototype. Here is what is real, what is demo, what is not proven and what is not built.
        </p>

        <div style={{ display: "grid", gap: "1rem" }}>
          <Card title="What is real">
            <ul>
              <li>The forecast comes from an actual model, not a made-up number.</li>
              <li>
                The model was tested on three public datasets: FreshRetailNet-50K (China), Favorita (Ecuador) and Dominick&apos;s
                Finer Foods (United States). Each dataset was trained and tested separately.
              </li>
            </ul>
          </Card>

          <Card title="Test results (the &quot;quick&quot; profile)">
            <p>
              Each row shows the best model on that dataset and how much smaller its average error (MAE) is than the habit of
              repeating the same day last week. Lower error is better. Units differ, so compare models within one dataset, not
              across datasets.
            </p>
            <div style={{ overflowX: "auto" }}>
              <table>
                <caption className="sr-only">Best model on each public dataset compared with same day last week</caption>
                <thead>
                  <tr>
                    <th scope="col">Dataset</th>
                    <th scope="col">Best model</th>
                    <th scope="col">MAE vs same day last week</th>
                    <th scope="col">Unit</th>
                  </tr>
                </thead>
                <tbody>
                  {RESULTS.map((r) => (
                    <tr key={r.dataset}>
                      <th scope="row">
                        {r.dataset} <span className="muted">({r.place})</span>
                      </th>
                      <td>{r.model}</td>
                      <td>{r.change}</td>
                      <td>{r.unit}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="muted">Source: the team&apos;s benchmark report. Dominick&apos;s results are in US dollars.</p>
          </Card>

          <Card title="What is demo">
            <ul>
              <li>All stores, items, sales, listings, orders, reviews and donations in this app are made up.</li>
              <li>Payment is a demo. No money moves and no card is charged.</li>
              <li>The register feed (connected mode) is a prototype, not a link to a real register.</li>
            </ul>
          </Card>

          <Card title="What is not proven">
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
          </Card>

          <Card title="What is not built">
            <ul>
              <li>Real logins with email (demo accounts only)</li>
              <li>Real payments</li>
              <li>Maps</li>
              <li>Delivery</li>
            </ul>
          </Card>

          <Card title="Food safety">
            <p>Food safety remains the responsibility of the store and the charity. This app does not check it for them.</p>
          </Card>
        </div>

        <p className="muted">
          <Link href="/">Back to the start page</Link>
        </p>
      </main>
    </div>
  );
}
