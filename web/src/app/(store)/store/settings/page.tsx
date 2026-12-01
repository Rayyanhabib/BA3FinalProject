"use client";

import { useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { useSession } from "@/lib/session";
import { Button, Card, ErrorMessage, StatusChip } from "@/components/ui";
import { StorePage } from "../_components/StoreNav";
import styles from "../_components/store.module.css";
import type { ModeResponse } from "@/lib/types";

export default function StoreSettings() {
  const { user, loading } = useSession();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ModeResponse | null>(null);
  const [copied, setCopied] = useState<"yes" | "no" | null>(null);

  const connected = result !== null || user?.store_mode === "connected";

  async function upgrade() {
    setBusy(true);
    setError(null);
    try {
      setResult(await api.store.upgradeMode());
      setConfirming(false);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.feed_key);
      setCopied("yes");
    } catch {
      setCopied("no");
    }
  }

  return (
    <StorePage title="Settings" intro="Your store mode and what it shares. Demo data.">
      <div className={styles.stack}>
        <Card title="Store mode">
          {loading ? (
            <p className="muted">Loading…</p>
          ) : (
            <p>
              Current mode: <StatusChip status={connected ? "connected" : "manual"} />
            </p>
          )}
          <p className="muted">Manual mode: you create each listing yourself. Connected mode adds a forecast and suggested listings.</p>
        </Card>

        {!connected && !loading && (
          <Card title="Upgrade to connected mode">
            <p>Here is what changes, in plain words:</p>
            <ul className={styles.list}>
              <li>Your store shares its sales data: which items sold, how many, and when. It does not share customer names or payment details.</li>
              <li>We use that data to forecast how many items will be left over, and to suggest listings you can approve, edit or skip.</li>
              <li>You get a feed key that a register or spreadsheet upload uses to send sales. The key is shown once.</li>
              <li>Forecasts are tested on public data only. Accuracy for Vietnamese stores is not proven, and the register feed is a prototype.</li>
              <li>You cannot go back to manual mode after upgrading in this demo.</li>
            </ul>
            {error && <ErrorMessage message={error} />}
            {confirming ? (
              <div className={styles.actions} style={{ marginTop: "1rem" }}>
                <Button onClick={upgrade} disabled={busy}>{busy ? "Upgrading…" : "Yes, share my sales data"}</Button>
                <Button variant="ghost" onClick={() => setConfirming(false)} disabled={busy}>Not now</Button>
              </div>
            ) : (
              <div style={{ marginTop: "1rem" }}>
                <Button onClick={() => setConfirming(true)}>Upgrade to connected mode</Button>
              </div>
            )}
          </Card>
        )}

        {result && (
          <Card title="Your feed key">
            <p className={styles.live} role="status">Copy this key now. It is shown once and we only keep a scrambled version.</p>
            <div className={styles.keybox}>
              <code>{result.feed_key}</code>
              <Button variant="secondary" onClick={copy}>Copy key</Button>
            </div>
            <p className="muted" aria-live="polite">
              {copied === "yes" && "Copied."}
              {copied === "no" && "Could not copy automatically. Select the key and copy it by hand."}
            </p>
            <p>{result.note} This is a demo key, not a real credential.</p>
            <Button href="/store/upload" variant="secondary">Upload past sales</Button>
          </Card>
        )}

        {connected && !result && !loading && (
          <Card title="Connected mode is on">
            <p>Your feed key was shown once when you upgraded and cannot be shown again. Open the pages below to continue.</p>
            <div className={styles.actions}>
              <Button href="/store/upload" variant="secondary">Upload sales</Button>
              <Button href="/store/forecast" variant="secondary">Forecast</Button>
            </div>
          </Card>
        )}
      </div>
    </StorePage>
  );
}
