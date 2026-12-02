import type { ShopListing } from "@/lib/types";

export interface Tag {
  id: string;
  label: string;
  match: (l: ShopListing) => boolean;
}

const discount = (l: ShopListing) => (l.regular_price_vnd > 0 ? Math.round((1 - l.price_vnd / l.regular_price_vnd) * 100) : 0);
const named = (l: ShopListing, re: RegExp) => re.test(l.item_name);

// Food types depend on the market: the same listing category means different food in Indiana and Ho Chi Minh City.
const TYPE_LABELS: Record<"US" | "VN", Record<string, string>> = {
  US: { bread: "Bakery", sticky: "Sandwiches", noodle: "Pasta and soup", rice: "Hot meals", salad: "Salads" },
  VN: { bread: "Bakery", sticky: "Sticky rice", noodle: "Noodles", rice: "Rice plates", salad: "Fresh rolls and salads" },
};

/** Quick-filter tags that have at least one listing. Order: deals, meal times, then food types. */
export function tagsFor(listings: ShopListing[], market: "US" | "VN"): Tag[] {
  const all: Tag[] = [
    { id: "deals", label: "Deals", match: (l) => discount(l) >= 20 },
    { id: "combos", label: "Combos", match: (l) => (l.includes?.length ?? 0) > 0 || named(l, /box|pair|combo|bundle|\(\d+\)|half/i) },
    { id: "breakfast", label: "Breakfast", match: (l) => l.category === "bread" || named(l, /croissant|quiche|bun|baguette/i) },
    { id: "lunch", label: "Lunch", match: (l) => ["sticky", "salad"].includes(l.category) || named(l, /sandwich|bowl|salad|roll/i) },
    { id: "dinner", label: "Dinner", match: (l) => ["rice", "noodle"].includes(l.category) || named(l, /plate|chicken|pasta/i) },
    { id: "desserts", label: "Desserts", match: (l) => l.category === "dessert" },
    ...Object.entries(TYPE_LABELS[market]).map(([key, label]) => ({ id: `type:${key}`, label, match: (l: ShopListing) => l.category === key })),
  ];
  return all.filter((t) => listings.some(t.match));
}

/** Words a search also matches besides the dish and store name. */
export function categoryWords(l: ShopListing, market: "US" | "VN"): string {
  return `${l.category} ${TYPE_LABELS[market][l.category] ?? ""}`;
}
