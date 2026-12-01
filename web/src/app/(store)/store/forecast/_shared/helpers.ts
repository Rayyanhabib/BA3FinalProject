import { imageFor, type FoodImage, type ImageTag } from "@/lib/images";

const RULES: [RegExp, ImageTag][] = [
  [/banh\s*mi|bánh\s*mì|sandwich/i, "banh-mi"],
  [/bao/i, "banh-bao"],
  [/com|cơm|rice/i, "com-tam"],
  [/goi\s*cuon|gỏi|spring/i, "goi-cuon"],
  [/che|chè/i, "che"],
  [/xoi|xôi/i, "xoi"],
  [/pizza/i, "pizza"],
  [/croissant|pastry|cake|banh ngot/i, "pastry"],
  [/bread|loaf|roll/i, "bread"],
  [/chicken|ga |gà/i, "rotisserie"],
  [/wrap/i, "wrap"],
  [/fruit|mango|thanh long/i, "fruit"],
];

/** A stable food photo for an item name. */
export function itemPhoto(name: string, seed: number): FoodImage {
  const hit = RULES.find(([re]) => re.test(name));
  return imageFor(hit ? hit[1] : "fresh", seed);
}

export function addDays(date: string, n: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

const long = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const short = new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "UTC" });
const dm = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

/** "Tuesday 2 December" from a YYYY-MM-DD string. */
export function longDate(date: string): string {
  return long.format(new Date(`${date}T12:00:00Z`)).replace(",", "");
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
