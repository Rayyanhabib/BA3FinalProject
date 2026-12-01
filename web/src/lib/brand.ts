// Company name is still a placeholder (see the open decisions in the project notes).
export const BRAND_NAME = "[Company name]";

export type Role = "shopper" | "store" | "charity";

export const ROLE_LABEL: Record<Role, string> = {
  shopper: "Shopper",
  store: "Store",
  charity: "Charity",
};

export type IconName =
  | "search"
  | "heart"
  | "cart"
  | "receipt"
  | "home"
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
}

// Tabs per role. Each later frontend issue adds pages at these paths.
export const NAV_TABS: Record<Role, NavTab[]> = {
  shopper: [
    { href: "/shop", label: "Browse", icon: "search" },
    { href: "/shop/favorites", label: "Favorites", icon: "heart" },
    { href: "/shop/cart", label: "Cart", icon: "cart" },
    { href: "/shop/orders", label: "Orders", icon: "receipt" },
  ],
  store: [
    { href: "/store", label: "Today", icon: "home" },
    { href: "/store/listings", label: "Listings", icon: "tag" },
    { href: "/store/orders", label: "Orders", icon: "receipt" },
    { href: "/store/forecast", label: "Forecast", icon: "chart" },
    { href: "/store/register", label: "Register", icon: "register" },
    { href: "/store/donations", label: "Donate", icon: "gift" },
  ],
  charity: [
    { href: "/charity", label: "Requests", icon: "gift" },
    { href: "/charity/accepted", label: "Accepted", icon: "check" },
    { href: "/charity/history", label: "History", icon: "clock" },
  ],
};

// Where the search box sends people, per role.
export const SEARCH_PATH: Record<Role, string> = {
  shopper: "/shop",
  store: "/store/listings",
  charity: "/charity",
};

export const LOGIN_PATH = "/login";
export const SIGNUP_PATH = "/signup";
export const LIMITS_PATH = "/limits";
