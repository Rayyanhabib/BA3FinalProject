"use client";

import { useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { useSession } from "@/lib/session";
import { BottomSheet, Button, Card, ErrorMessage, Skeleton, StatusChip, useToast } from "@/components/ui";
import { StorePage } from "../_components/StorePage";
import styles from "../_components/store.module.css";
import type { ModeResponse } from "@/lib/types";

export default function StoreSettings() {
  const toast = useToast();
  const { user, loading } = useSession();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ModeResponse | null>(null);
  const [copyFailed, setCopyFailed] = useState(false);

  const connected = result !== null || user?.store_mode === "connected";

  async function upgrade() {
    setBusy(true);
    setError(null);
    try {
      setResult(await api.store.upgradeMode());
      setConfirming(false);
      toast.show("Connected mode is on");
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
      setCopyFailed(false);
      toast.show("Key copied");
    } catch {
      setCopyFailed(true);
    }
  }

  return (
    <StorePage title="Settings">
      <div className={styles.stack}>
        <Card title="Your store mode">
          {loading ? (
            <Skeleton height={96} radius={22} />
          ) : (
            <div className={styles.modes}>
              <div className={styles.mode} data-on={!connected}>
                <h3>Manual mode {!connected && <StatusChip status="active" label="You are here" />}</h3>
                <p>You create each listing yourself.</p>
              </div>
              <div className={styles.mode} data-on={connected}>
                <h3>Connected mode {connected && <StatusChip status="active" label="You are here" />}</h3>
                <p>Your sales feed a forecast and suggested listings.</p>
              </div>
            </div>
          )}
        </Card>

        {!connected && !loading && (
          <Card tone="soft" title="Switch to connected mode?">
            <ul className={styles.checks}>
              <li>Shares which items sold, how many and when. No customer names or payment details.</li>
              <li>Forecasts leftovers and suggests listings you can approve, edit or skip.</li>
              <li>Gives you a feed key, shown once.</li>
            </ul>
            <Button onClick={() => { setError(null); setConfirming(true); }}>Switch</Button>
          </Card>
        )}

        {result && (
          <Card title="Your feed key">
            <p className={styles.notice} role="status">Copy this key now. It is shown once.</p>
            <div className={styles.keybox}>
              <code>{result.feed_key}</code>
              <Button variant="secondary" onClick={copy}>Copy key</Button>
            </div>
            {copyFailed && <p className="field-error" role="alert">Could not copy automatically. Select the key and copy it by hand.</p>}
            <p>{result.note}</p>
            <Button href="/store/upload" variant="secondary">Upload past sales</Button>
          </Card>
        )}

        {connected && !result && !loading && (
          <Card tone="soft" title="Connected mode is on">
            <p>Your feed key was shown once and cannot be shown again.</p>
            <Button href="/store/upload" variant="secondary">Upload sales</Button>
          </Card>
        )}
      </div>

      <BottomSheet open={confirming} onClose={() => !busy && setConfirming(false)} title="Share your sales data?">
        <p className={styles.sheetText}>
          Forecast accuracy for Indiana stores has not been measured yet. You cannot go back to manual mode after switching.
        </p>
        {error && <ErrorMessage message={error} />}
        <div className={styles.sheetActions}>
          <Button onClick={upgrade} disabled={busy}>{busy ? "Switching…" : "Yes, share my sales data"}</Button>
          <Button variant="secondary" onClick={() => setConfirming(false)} disabled={busy}>Not now</Button>
        </div>
      </BottomSheet>
    </StorePage>
  );
}
