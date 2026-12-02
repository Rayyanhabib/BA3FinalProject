// Starter menu and sales for the sample register. Prices are in US cents.
import { sampleStoreItems } from "@/lib/samples";
import type { Item } from "@/lib/types";

export const SAMPLE_ITEMS: Item[] = sampleStoreItems.slice(0, 6);

export interface SaleLine {
  name: string;
  units: number;
  price: number;
}
const at = (i: number, units: number): SaleLine => ({ name: SAMPLE_ITEMS[i].name, units, price: SAMPLE_ITEMS[i].regular_price_vnd });

/** Five fixed sales, so every run looks the same. */
export const SAMPLE_SALES: SaleLine[][] = [
  [at(0, 2), at(4, 1)],
  [at(1, 1)],
  [at(2, 3), at(5, 2)],
  [at(3, 1), at(4, 1)],
  [at(0, 1), at(1, 2)],
];
