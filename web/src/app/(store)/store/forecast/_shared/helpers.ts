import type { FoodImage } from "@/lib/images";
import { photoFor } from "../../_components/pickPhoto";

/** A stable food photo for an item name. */
export function itemPhoto(name: string, seed: number): FoodImage {
  return photoFor(name, "other", seed);
}

export function addDays(date: string, n: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

const long = new Intl.DateTimeFormat("en-US", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const short = new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "UTC" });
const dm = new Intl.DateTimeFormat("en-US", { day: "numeric", month: "short", timeZone: "UTC" });

/** "Tuesday, December 2" from a YYYY-MM-DD string. */
export function longDate(date: string): string {
  return long.format(new Date(`${date}T12:00:00Z`));
}
export function weekday(date: string): string {
  return short.format(new Date(`${date}T12:00:00Z`));
}
export function dayMonth(date: string): string {
  return dm.format(new Date(`${date}T12:00:00Z`));
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

const dn = new Intl.DateTimeFormat("en-US", { day: "numeric", timeZone: "UTC" });
/** "2" from a YYYY-MM-DD string. */
export function dayNum(date: string): string {
  return dn.format(new Date(`${date}T12:00:00Z`));
}
