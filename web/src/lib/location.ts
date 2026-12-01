"use client";

// Where the shopper is looking for food. Matching is done in the browser from typed text or the browser's
// own geolocation; nothing is sent over the network.
import { useCallback, useEffect, useState } from "react";

export type Region = {
  id: string;
  label: string;
  country: "US" | "VN";
  currency: "USD" | "VND";
  locale: string;
  timeZone: string;
};

const INDIANA = { country: "US", currency: "USD", locale: "en-US", timeZone: "America/Indiana/Indianapolis" } as const;

export const REGIONS: Region[] = [
  { id: "greencastle", label: "Greencastle, IN", ...INDIANA },
  { id: "indianapolis", label: "Indianapolis, IN", ...INDIANA },
  { id: "bloomington", label: "Bloomington, IN", ...INDIANA },
  { id: "west-lafayette", label: "West Lafayette, IN", ...INDIANA },
  { id: "fort-wayne", label: "Fort Wayne, IN", ...INDIANA },
  { id: "ho-chi-minh-city", label: "Ho Chi Minh City, Vietnam", country: "VN", currency: "VND", locale: "en-US", timeZone: "Asia/Ho_Chi_Minh" },
];

const byId = new Map(REGIONS.map((r) => [r.id, r]));

// Words that point at a region. Longer phrases are checked first.
const KEYWORDS: [string, string][] = [
  ["west lafayette", "west-lafayette"],
  ["purdue", "west-lafayette"],
  ["fort wayne", "fort-wayne"],
  ["ft wayne", "fort-wayne"],
  ["greencastle", "greencastle"],
  ["depauw", "greencastle"],
  ["bloomington", "bloomington"],
  ["indianapolis", "indianapolis"],
  ["indy", "indianapolis"],
  ["indiana", "indianapolis"],
  ["ho chi minh", "ho-chi-minh-city"],
  ["hochiminh", "ho-chi-minh-city"],
  ["sai gon", "ho-chi-minh-city"],
  ["saigon", "ho-chi-minh-city"],
  ["hcmc", "ho-chi-minh-city"],
  ["tphcm", "ho-chi-minh-city"],
  ["vietnam", "ho-chi-minh-city"],
  ["viet nam", "ho-chi-minh-city"],
];

function regionForZip(zip: string): string {
  if (zip === "46135") return "greencastle";
  if (zip.startsWith("474")) return "bloomington";
  if (zip === "47906" || zip === "47907") return "west-lafayette";
  if (zip.startsWith("468")) return "fort-wayne";
  return "indianapolis"; // any other 46xxx or 47xxx ZIP is in Indiana
}

/** Matches typed text (town, state, ZIP code, city name) to a region. Returns null when it is not recognized. */
export function matchRegion(query: string): Region | null {
  const text = query
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[.,]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!text) return null;
  for (const [word, id] of KEYWORDS) {
    if (text.includes(word)) return byId.get(id) ?? null;
  }
  const zip = text.match(/(?:^|\D)((?:46|47)\d{3})(?:\D|$)/);
  if (zip) return byId.get(regionForZip(zip[1])) ?? null;
  return null;
}

const COORDS: Record<string, [number, number]> = {
  greencastle: [39.6445, -86.8645],
  indianapolis: [39.7684, -86.1581],
  bloomington: [39.1653, -86.5264],
  "west-lafayette": [40.4259, -86.9081],
  "fort-wayne": [41.0793, -85.1394],
  "ho-chi-minh-city": [10.7769, 106.7009],
};
// Farther than this from every region and we do not guess.
const MAX_DISTANCE_KM = 400;

function distanceKm(a: [number, number], b: [number, number]): number {
  const rad = Math.PI / 180;
  const dLat = (b[0] - a[0]) * rad;
  const dLon = (b[1] - a[1]) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLon / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

function nearestRegion(lat: number, lon: number): Region | null {
  let best: { id: string; km: number } | null = null;
  for (const [id, point] of Object.entries(COORDS)) {
    const km = distanceKm([lat, lon], point);
    if (!best || km < best.km) best = { id, km };
  }
  return best && best.km <= MAX_DISTANCE_KM ? (byId.get(best.id) ?? null) : null;
}

const KEY = "mt2.location.v1";
let current: string | null = null;
let loaded = false;
const listeners = new Set<() => void>();

function readStorage() {
  if (loaded) return;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(KEY);
    current = raw && byId.has(raw) ? raw : null;
  } catch {
    current = null;
  }
}

function write(id: string | null) {
  current = id;
  try {
    if (id) window.localStorage.setItem(KEY, id);
    else window.localStorage.removeItem(KEY);
  } catch {
    // Storage can be blocked; the choice then lasts until the page is closed.
  }
  listeners.forEach((fn) => fn());
}

export function useLocation(): {
  region: Region | null;
  ready: boolean;
  setFromQuery(text: string): boolean;
  setRegion(id: string): void;
  useMyLocation(): Promise<boolean>;
  clear(): void;
} {
  const [, bump] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    readStorage();
    setReady(true);
    const fn = () => bump((n) => n + 1);
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  }, []);

  const setRegion = useCallback((id: string) => {
    if (byId.has(id)) write(id);
  }, []);

  const setFromQuery = useCallback((text: string) => {
    const match = matchRegion(text);
    if (!match) return false;
    write(match.id);
    return true;
  }, []);

  const useMyLocation = useCallback(
    () =>
      new Promise<boolean>((resolve) => {
        if (typeof navigator === "undefined" || !navigator.geolocation) return resolve(false);
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const match = nearestRegion(pos.coords.latitude, pos.coords.longitude);
            if (match) write(match.id);
            resolve(match !== null);
          },
          () => resolve(false),
          { timeout: 10000, maximumAge: 600000 },
        );
      }),
    [],
  );

  const clear = useCallback(() => write(null), []);

  return { region: ready && current ? (byId.get(current) ?? null) : null, ready, setFromQuery, setRegion, useMyLocation, clear };
}
