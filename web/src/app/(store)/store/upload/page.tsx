"use client";

import { useRef, useState } from "react";
import { api, errorMessage, USE_SAMPLES } from "@/lib/api";
import { Button, Card, ErrorMessage, StepHeader, SuccessCheck, useToast } from "@/components/ui";
import { longDate, plural } from "../forecast/_shared/helpers";
import type { FeedUploadResponse } from "@/lib/types";
import { ConnectedOnly } from "../forecast/_shared/Connected";
import styles from "./upload.module.css";

const TEMPLATE = "date,item,units_sold,made,sold_out,discount,event,price\n2026-12-01,Example item,12,14,0,0,0,25000\n";
const MAX_BYTES = 25 * 1024 * 1024;
const STEPS = ["Choose file", "Check", "Results"];

const COLUMNS = [
  { name: "date", req: true },
  { name: "item", req: true },
  { name: "units_sold", req: true },
  { name: "made" },
  { name: "sold_out" },
  { name: "discount" },
  { name: "event" },
  { name: "price" },
];

function size(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** Turn a server message into a sentence a shop owner can act on. */
function friendly(raw: string): string {
  const m = raw.toLowerCase();
  if (m.includes("column") || m.includes("header")) return `The file is missing a column we need. ${raw}`;
  if (m.includes("date")) return `We could not read a date in the file. ${raw}`;
  if (m.includes("row") && (m.includes("large") || m.includes("many") || m.includes("limit"))) return `The file has too many rows. ${raw}`;
  return raw;
}

type Problem = { title: string; message: string };

function Upload() {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [result, setResult] = useState<FeedUploadResponse | null>(null);
  const toast = useToast();
  const current = result ? 2 : busy ? 1 : 0;

  function reset() {
    setFile(null);
    setResult(null);
    setProblem(null);
    if (input.current) input.current.value = "";
  }

  function pick(f: File | undefined) {
    setResult(null);
    setProblem(null);
    if (!f) return;
    if (!/\.csv$/i.test(f.name)) {
      setFile(null);
      setProblem({ title: "That is not a CSV file", message: `"${f.name}" does not end in .csv. In Excel or Google Sheets, choose File, then Save as or Download, then CSV.` });
      return;
    }
    if (f.size === 0) {
      setFile(null);
      setProblem({ title: "That file is empty", message: "The file has nothing in it. Open it, check your sales are there, and save it again." });
      return;
    }
    if (f.size > MAX_BYTES) {
      setFile(null);
      setProblem({ title: "That file is too big", message: `It is ${size(f.size)} and the limit is ${size(MAX_BYTES)}. Try sending fewer days at a time.` });
      return;
    }
    setFile(f);
  }

  async function send() {
    if (!file) return;
    setBusy(true);
    setProblem(null);
    setResult(null);
    try {
      const res = await api.feed.upload(file);
      setResult(res);
      toast.show("Sales loaded. Forecasts now use this history.", { tone: "success" });
    } catch (e) {
      setProblem({ title: "We could not use that file", message: friendly(errorMessage(e)) });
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
      <StepHeader steps={STEPS} current={current} />

      {current === 0 && (
        <>
          <Card title="Start with the template" tone="soft">
            <div className={styles.tpl}>
              <p>Use one row for each item on each day. Only the three green columns are required. The others make the forecast better.</p>
              <ul className={styles.cols} aria-label="Columns">
                {COLUMNS.map((c) => (
                  <li key={c.name} className={c.req ? styles.req : undefined}>{c.name}</li>
                ))}
              </ul>
              {USE_SAMPLES ? (
                <Button variant="secondary" onClick={downloadSample}>Download the CSV template</Button>
              ) : (
                <a className="btn btn-secondary" href={api.feed.templateUrl()} download>Download the CSV template</a>
              )}
            </div>
          </Card>

          <div
            className={`${styles.drop} ${over ? styles.over : ""}`}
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
            <span className={styles.dropIcon} aria-hidden="true">
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 16V5m0 0-4 4m4-4 4 4M5 15v4h14v-4" />
              </svg>
            </span>
            <h2>{file ? "Ready to check" : "Add your sales file"}</h2>
            {!file && (
              <p>
                Tap the button to choose a CSV file<span className={styles.dragOnly}>, or drag it onto this box</span>. Up to 200,000 rows.
              </p>
            )}
            {file && (
              <div className={styles.file} style={{ width: "100%" }}>
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M6 3h8l4 4v14H6V3Zm8 0v4h4" />
                </svg>
                <span className={styles.fileInfo}>
                  <b>{file.name}</b>
                  <small>{size(file.size)}</small>
                </span>
              </div>
            )}
            <input ref={input} type="file" accept=".csv,text/csv" className="sr-only" aria-label="CSV file" onChange={(e) => pick(e.target.files?.[0])} tabIndex={-1} />
            <div className={styles.actions} style={{ width: "100%", maxWidth: 360 }}>
              {file ? (
                <>
                  <Button block onClick={send}>Check and upload</Button>
                  <Button block variant="ghost" onClick={() => input.current?.click()}>Choose a different file</Button>
                </>
              ) : (
                <Button block onClick={() => input.current?.click()}>Choose a file</Button>
              )}
            </div>
          </div>

          {problem && (
            <div className={styles.problem} role="alert">
              <ErrorMessage message={`${problem.title}. ${problem.message}`} onRetry={file ? send : () => input.current?.click()} />
              <ul className={styles.tips}>
                <li>The first row must name the columns: date, item and units_sold at least.</li>
                <li>Write dates like 2026-12-01 (year, month, day).</li>
                <li>Still stuck? Download the template above and paste your numbers into it.</li>
              </ul>
            </div>
          )}
        </>
      )}

      {current === 1 && (
        <div className={styles.checking} role="status">
          <span className={styles.spin} aria-hidden="true" />
          <h2>Checking your file</h2>
          <p>We are reading {file?.name}. This takes a few seconds.</p>
        </div>
      )}

      {current === 2 && result && (
        <Card>
          <div className={styles.done}>
            <SuccessCheck />
            <h2>Your sales are loaded</h2>
            <p>
              We read {plural(result.rows_loaded, "row")} for {plural(result.items, "item")} over {plural(result.days, "day")}. The latest day is {longDate(result.last_sale_date)}.
            </p>
            <div className={styles.stats}>
              <div className={styles.stat}><span>Rows loaded</span><strong>{result.rows_loaded}</strong></div>
              <div className={styles.stat}><span>Items</span><strong>{result.items}</strong></div>
              <div className={styles.stat}><span>Days</span><strong>{result.days}</strong></div>
              <div className={styles.stat}><span>Last day</span><strong>{result.last_sale_date.slice(5).replace("-", "/")}</strong></div>
            </div>
            {result.notes.length > 0 && (
              <div className={styles.notesBox}>
                <h3>What we changed to read your file</h3>
                <ul className={styles.notes}>
                  {result.notes.map((n) => (
                    <li key={n}>{n}</li>
                  ))}
                </ul>
              </div>
            )}
            <div className={styles.next}>
              <Button href="/store/forecast">See the forecast</Button>
              <Button variant="secondary" onClick={reset}>Upload another file</Button>
            </div>
            <p className={styles.fine} style={{ marginTop: "var(--sp-3)" }}>Forecasts in this build use sample numbers.</p>
          </div>
        </Card>
      )}
    </div>
  );
}

export default function UploadPage() {
  return (
    <ConnectedOnly title="Upload sales" subtitle="Add your sales history so the forecast learns your shop.">
      {() => <Upload />}
    </ConnectedOnly>
  );
}
