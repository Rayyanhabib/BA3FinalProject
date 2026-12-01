"use client";

import { useState } from "react";
import { Button, Drawer } from "@/components/ui";
import { REGIONS, useLocation } from "@/lib/location";
import s from "./home.module.css";

/** "Where should we look?" Pick a suggested place, type an address, town or ZIP, or use the device location. */
export function LocationDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const loc = useLocation();
  const [text, setText] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (loc.setFromQuery(text)) {
      setText("");
      setNote(null);
      onClose();
    } else {
      setNote("We could not find that. Try a town or ZIP code.");
    }
  }

  async function here() {
    setBusy(true);
    setNote(null);
    const ok = await loc.useMyLocation();
    setBusy(false);
    if (ok) onClose();
    else setNote("We could not tell where you are. Try a town or ZIP code.");
  }

  return (
    <Drawer open={open} onClose={onClose} title="Where should we look?">
      <div className={s.whereBody}>
        <div className={s.center}>
          <Button variant="secondary" onClick={here} disabled={busy}>
            {busy ? "Looking..." : "Use my location"}
          </Button>
        </div>
        <form className={s.whereForm} onSubmit={submit}>
          <label htmlFor="where-q" className="sr-only">
            Address, town or ZIP code
          </label>
          <input id="where-q" className={s.input} value={text} onChange={(e) => setText(e.target.value)} placeholder="Address, town or ZIP" autoComplete="postal-code" />
          <Button type="submit" disabled={!text.trim()}>
            Go
          </Button>
        </form>
        {note && (
          <p role="alert" className="field-error" style={{ margin: 0 }}>
            {note}
          </p>
        )}
        <ul className={s.places} aria-label="Suggested places">
          {REGIONS.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                className={s.place}
                aria-current={loc.region?.id === r.id ? "true" : undefined}
                onClick={() => {
                  loc.setRegion(r.id);
                  onClose();
                }}
              >
                <span>{r.label}</span>
                {loc.region?.id === r.id && <span className={s.here}>Current</span>}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </Drawer>
  );
}
