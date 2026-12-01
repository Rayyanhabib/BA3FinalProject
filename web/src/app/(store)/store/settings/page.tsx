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
    <StorePage title="Settings" subtitle="How your store works with the app, in plain words.">
      <div className={styles.stack}>
        <Card title="Your store mode">
          {loading ? (
            <Skeleton height={96} radius={16} />
          ) : (
            <div className={styles.modes}>
              <div className={styles.mode} data-on={!connected}>
                <h3>Manual mode {!connected && <StatusChip status="active" label="You are here" />}</h3>
                <p>You create each listing yourself. Nothing about your sales is shared.</p>
              </div>
              <div className={styles.mode} data-on={connected}>
                <h3>Connected mode {connected && <StatusChip status="active" label="You are here" />}</h3>
                <p>Your sales data feeds a forecast of leftovers and suggested listings you approve with one tap.</p>
              </div>
            </div>
          )}
        </Card>

        {!connected && !loading && (
          <Card tone="soft" title="Switch to connected mode?">
            <p>It is optional. Manual mode keeps working. If you switch, this is what changes:</p>
            <ul className={styles.checks}>
              <li>Your store shares which items sold, how many and when. It does not share customer names or payment details.</li>
              <li>We use it to forecast how many items will be left over and to suggest listings you can approve, edit or skip.</li>
              <li>You get a feed key that a register or a spreadsheet upload uses to send sales. The key is shown once.</li>
            </ul>
            <Button onClick={() => { setError(null); setConfirming(true); }}>See details and switch</Button>
          </Card>
        )}

        {result && (
          <Card title="Your feed key">
            <p className={styles.notice} role="status">Copy this key now. It is shown once and we only keep a scrambled version.</p>
            <div className={styles.keybox}>
              <code>{result.feed_key}</code>
              <Button variant="secondary" onClick={copy}>Copy key</Button>
            </div>
            {copyFailed && <p className="field-error" role="alert">Could not copy automatically. Select the key and copy it by hand.</p>}
            <p>{result.note} This is a prototype key, not a real credential.</p>
            <Button href="/store/upload" variant="secondary">Upload past sales</Button>
          </Card>
        )}

        {connected && !result && !loading && (
          <Card tone="soft" title="Connected mode is on">
            <p>Your feed key was shown once when you switched and cannot be shown again. Open these pages to continue.</p>
            <div className={styles.actions}>
              <Button href="/store/upload" variant="secondary" size="sm">Upload sales</Button>
              <Button href="/store/forecast" variant="secondary" size="sm">Forecast</Button>
              <Button href="/register" variant="secondary" size="sm">Register</Button>
            </div>
          </Card>
        )}
      </div>

      <BottomSheet open={confirming} onClose={() => !busy && setConfirming(false)} title="Share your sales data?">
        <p className={styles.sheetText}>
          Forecasts are tested on public data only. Accuracy for Vietnamese stores is not proven, and the register feed is a prototype.
          You cannot go back to manual mode after switching in this prototype.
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
