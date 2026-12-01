"use client";

import { useRef, useState } from "react";
import { api, errorMessage, USE_SAMPLES } from "@/lib/api";
import { Card, ErrorMessage } from "@/components/ui";
import type { FeedUploadResponse } from "@/lib/types";
import { ConnectedOnly, Demo, styles } from "../forecast/_shared/Connected";

const TEMPLATE = "date,item,units_sold,made,sold_out,discount,event,price\n2026-12-01,Example item,12,14,0,0,0,25000\n";

function Upload() {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<FeedUploadResponse | null>(null);

  function pick(f: File | undefined) {
    setResult(null);
    setError(null);
    if (!f) return;
    if (!/\.csv$/i.test(f.name)) {
      setFile(null);
      setError("Please choose a CSV file (a name ending in .csv).");
      return;
    }
    setFile(f);
  }

  async function send() {
    if (!file) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      setResult(await api.feed.upload(file));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  function downloadSample() {
    const url = URL.createObjectURL(new Blob([TEMPLATE], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "sales-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className={styles.stack}>
      <Card title="1. Get the template">
        <p>One row per item per day. Columns: date, item, units_sold, made, sold_out, discount, event, price. Only date, item and units_sold are required.</p>
        {USE_SAMPLES ? (
          <button type="button" className="btn btn-secondary" onClick={downloadSample}>Download CSV template</button>
        ) : (
          <a className="btn btn-secondary" href={api.feed.templateUrl()} download>Download CSV template</a>
        )}
      </Card>

      <Card title="2. Upload your sales CSV">
        <div
          className={`${styles.drop} ${over ? styles.dropActive : ""}`}
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            pick(e.dataTransfer.files[0]);
          }}
        >
          <p style={{ marginTop: 0 }}>Drag a CSV file here, or</p>
          <button type="button" className="btn btn-secondary" onClick={() => input.current?.click()}>Choose a file</button>
          <input ref={input} type="file" accept=".csv,text/csv" className="sr-only" aria-label="CSV file" onChange={(e) => pick(e.target.files?.[0])} />
          <p className="muted" style={{ marginBottom: 0 }}>{file ? `Selected: ${file.name}` : "Up to 200,000 rows."}</p>
        </div>
        <div style={{ marginTop: ".75rem" }}>
          <button type="button" className="btn btn-primary" disabled={!file || busy} onClick={send}>
            {busy ? "Uploading..." : "Upload"}
          </button>
        </div>
        {error && (
          <div style={{ marginTop: ".75rem" }}>
            <ErrorMessage message={error} />
          </div>
        )}
      </Card>

      {result && (
        <Card title="Upload result">
          <div className={styles.stat}>
            <div><span className="muted">Rows loaded</span><strong>{result.rows_loaded}</strong></div>
            <div><span className="muted">Items</span><strong>{result.items}</strong></div>
            <div><span className="muted">Days</span><strong>{result.days}</strong></div>
            <div><span className="muted">Last sale date</span><strong style={{ fontSize: "1.1rem" }}>{result.last_sale_date}</strong></div>
          </div>
          {result.notes.length > 0 && (
            <>
              <h3 style={{ marginTop: "1rem" }}>Notes</h3>
              <ul>
                {result.notes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            </>
          )}
          <p className="muted" style={{ marginBottom: 0 }}>Forecasts now use this history.<Demo /></p>
        </Card>
      )}
    </div>
  );
}

export default function UploadPage() {
  return <ConnectedOnly title="Upload sales">{() => <Upload />}</ConnectedOnly>;
}
