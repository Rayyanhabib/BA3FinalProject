export const BRAND_NAME = "Make That Two!";
export const SLOGAN = "Good for your wallet, great for the planet.";

export type Role = "shopper" | "store" | "charity";

export const ROLE_LABEL: Record<Role, string> = {
  shopper: "Shopper",
  store: "Store",
  charity: "Community partner",
};

export type IconName =
  | "search"
  | "heart"
  | "cart"
  | "receipt"
  | "home"
  | "store"
  | "settings"
  | "tag"
  | "chart"
  | "register"
  | "gift"
  | "clock"
  | "check";

export interface NavTab {
  href: string;
  label: string;
  icon: IconName;
  /** Extra path prefixes that keep this tab highlighted (the tab's own route and nested routes always do). */
  match?: string[];
}

// Tabs per role. Each later frontend issue adds pages at these paths.
export const NAV_TABS: Record<Role, NavTab[]> = {
  shopper: [
    { href: "/shop", label: "Home", icon: "home" },
    { href: "/shop/browse", label: "Browse", icon: "search" },
    { href: "/shop/stores", label: "Stores", icon: "store" },
    { href: "/shop/favorites", label: "Favorites", icon: "heart" },
    { href: "/shop/orders", label: "Orders", icon: "receipt" },
  ],
  // Connected-mode store tabs. Manual-mode stores get STORE_MANUAL_TABS (see tabsFor).
  store: [
    { href: "/store", label: "Today", icon: "home" },
    { href: "/store/listings", label: "Listings", icon: "tag" },
    { href: "/store/orders", label: "Orders", icon: "receipt" },
    {
      href: "/store/forecast",
      label: "Forecast",
      icon: "chart",
      match: ["/store/forecast", "/store/suggestions", "/store/insights", "/store/upload"],
    },
    { href: "/register", label: "Register", icon: "register" },
    { href: "/store/donations", label: "Donate", icon: "gift" },
    { href: "/store/settings", label: "Settings", icon: "settings" },
  ],
  charity: [
    { href: "/charity", label: "Requests", icon: "gift" },
    { href: "/charity/accepted", label: "Accepted", icon: "check" },
    { href: "/charity/history", label: "History", icon: "clock" },
  ],
};

// A manual-mode store has no forecast or register pages, and starts listings by hand.
export const STORE_MANUAL_TABS: NavTab[] = [
  { href: "/store", label: "Today", icon: "home" },
  { href: "/store/new", label: "New listing", icon: "tag" },
  { href: "/store/listings", label: "Listings", icon: "store" },
  { href: "/store/orders", label: "Orders", icon: "receipt" },
  { href: "/store/donations", label: "Donate", icon: "gift" },
  { href: "/store/settings", label: "Settings", icon: "settings" },
];

/** Tabs for a role. Stores see their own mode's pages; the other roles have one list. */
export function tabsFor(role: Role, storeMode?: "manual" | "connected" | null): NavTab[] {
  if (role === "store" && storeMode === "manual") return STORE_MANUAL_TABS;
  return NAV_TABS[role];
}

/** Where a signed-in user lands: the first tab of their own system. */
export function homeFor(role: Role): string {
  return NAV_TABS[role][0].href;
}

// Where the search box sends people, per role.
export const SEARCH_PATH: Record<Role, string> = {
  shopper: "/shop/browse",
  store: "/store/listings",
  charity: "/charity",
};

export const LOGIN_PATH = "/login";
export const SIGNUP_PATH = "/signup";
