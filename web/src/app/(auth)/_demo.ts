import { NAV_TABS, type IconName } from "@/lib/brand";
import type { Role } from "@/lib/types";

/** Where each role lands after signing in: the first tab of its own system. */
export function homeFor(role: Role): string {
  return NAV_TABS[role][0].href;
}

/** Demo passcode. It is not a real credential and is shown on screen on purpose. */
export const DEMO_PASSCODE = "demo1234";

export const DEMO_ACCOUNTS: { role: Role; display_name: string }[] = [
  { role: "shopper", display_name: "Avery Collins" },
  { role: "store", display_name: "Dana Whitfield" },
  { role: "charity", display_name: "Heartland Pantry team" },
];

export const STORE_CATEGORIES: { value: string; label: string }[] = [
  { value: "bakery", label: "Bakery" },
  { value: "cafe", label: "Cafe" },
  { value: "restaurant", label: "Restaurant" },
  { value: "grocery", label: "Grocery" },
];

export const DISTRICTS = ["Greencastle", "Indianapolis", "Bloomington", "West Lafayette", "Fort Wayne"];

export function isRole(value: string | null): value is Role {
  return value === "shopper" || value === "store" || value === "charity";
}

/** Words and icon for each role, shared by the chooser, sign-in and sign-up. */
export const ROLE_META: Record<Role, { icon: IconName; label: string; noun: string; line: string }> = {
  shopper: { icon: "cart", label: "Shopper", noun: "a shopper", line: "Fresh local food at friendly prices." },
  store: { icon: "store", label: "Store", noun: "a store", line: "Turn leftovers into sales and plan tomorrow's batch." },
  charity: { icon: "heart", label: "Community partner", noun: "a community partner", line: "Receive surplus food to feed neighbors and cut local waste." },
};
