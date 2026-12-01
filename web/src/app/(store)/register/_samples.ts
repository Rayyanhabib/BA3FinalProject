// Made-up demo menu and sales for the prototype register. Not real products or customers.
import type { Item } from "@/lib/types";

export const SAMPLE_ITEMS: Item[] = [
  { id: 31, name: "Banh mi thit", category: "bread", regular_price_vnd: 25000, active: true },
  { id: 32, name: "Banh mi trung", category: "bread", regular_price_vnd: 20000, active: true },
  { id: 33, name: "Banh bong lan", category: "pastry", regular_price_vnd: 18000, active: true },
  { id: 34, name: "Banh cuon", category: "pastry", regular_price_vnd: 30000, active: true },
  { id: 35, name: "Tra dao", category: "drink", regular_price_vnd: 22000, active: true },
  { id: 36, name: "Ca phe sua", category: "drink", regular_price_vnd: 20000, active: true },
];

export interface SaleLine {
  name: string;
  units: number;
  price: number;
}
const at = (i: number, units: number): SaleLine => ({ name: SAMPLE_ITEMS[i].name, units, price: SAMPLE_ITEMS[i].regular_price_vnd });

/** Five fixed sales, so every video take looks the same. */
export const SAMPLE_SALES: SaleLine[][] = [
  [at(0, 2), at(4, 1)],
  [at(1, 1)],
  [at(2, 3), at(5, 2)],
  [at(3, 1), at(4, 1)],
  [at(0, 1), at(1, 2)],
];
