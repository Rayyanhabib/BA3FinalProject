import { NAV_TABS } from "@/lib/brand";
import type { Role } from "@/lib/types";

/** Where each role lands after signing in: the first tab of its own system. */
export function homeFor(role: Role): string {
  return NAV_TABS[role][0].href;
}

/** Demo passcode. It is not a real credential and is shown on screen on purpose. */
export const DEMO_PASSCODE = "demo1234";

export const DEMO_ACCOUNTS: { role: Role; display_name: string }[] = [
  { role: "shopper", display_name: "Linh T." },
  { role: "store", display_name: "Anh Duong" },
  { role: "charity", display_name: "Mai Am Demo" },
];

export const STORE_CATEGORIES: { value: string; label: string }[] = [
  { value: "bakery", label: "Bakery" },
  { value: "cafe", label: "Cafe" },
  { value: "restaurant", label: "Restaurant" },
  { value: "grocery", label: "Grocery" },
];

export const DISTRICTS = ["Quan 1", "Quan 3", "Quan 5", "Quan 7", "Binh Thanh", "Phu Nhuan", "Thu Duc"];

export function isRole(value: string | null): value is Role {
  return value === "shopper" || value === "store" || value === "charity";
}
