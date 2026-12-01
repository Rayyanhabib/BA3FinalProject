// Fictional menu and sales for the prototype register. Prices are in US cents.
import type { Item } from "@/lib/types";

export const SAMPLE_ITEMS: Item[] = [
  { id: 31, name: "Butter croissant", category: "bread", regular_price_vnd: 350, active: true },
  { id: 32, name: "Turkey sandwich", category: "bread", regular_price_vnd: 800, active: true },
  { id: 33, name: "Blueberry muffin", category: "pastry", regular_price_vnd: 375, active: true },
  { id: 34, name: "Veggie quiche slice", category: "pastry", regular_price_vnd: 600, active: true },
  { id: 35, name: "Iced tea", category: "drink", regular_price_vnd: 300, active: true },
  { id: 36, name: "Latte", category: "drink", regular_price_vnd: 450, active: true },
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
