import { formatTime } from "@/lib/format";
import { toLocalInput } from "./useLoad";

const STEP = 15 * 60000;

export type TimeChoice = { label: string; value: string };

/**
 * Up to six pickup times in 15-minute steps, starting with the earliest one that is still possible
 * (now rounded up, or the start of the window). Values are Indiana datetime-local strings.
 */
export function suggestTimes(startIso: string, endIso: string, now = Date.now()): TimeChoice[] {
  const s = new Date(startIso).getTime();
  const e = new Date(endIso).getTime();
  let first = Math.max(s, Math.ceil(now / STEP) * STEP);
  // A window that has already passed (old sample data) starts from its own beginning.
  if (first > e) first = Math.ceil(s / STEP) * STEP;
  const out: TimeChoice[] = [];
  for (let t = first; t <= e && out.length < 6; t += STEP) {
    const iso = new Date(t).toISOString();
    out.push({ label: formatTime(iso), value: toLocalInput(iso) });
  }
  if (!out.length) out.push({ label: formatTime(startIso), value: toLocalInput(startIso) });
  return out;
}
