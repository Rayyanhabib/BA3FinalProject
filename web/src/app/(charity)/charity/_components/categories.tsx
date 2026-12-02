// Food categories for the offer tiles, worked out from the item name. Line icons match the shopper tiles.
export type CategoryId = "bakery" | "meals" | "sandwiches" | "pasta" | "desserts" | "produce" | "other";

export const CATEGORIES: { id: CategoryId; label: string; re: RegExp }[] = [
  { id: "bakery", label: "Bakery", re: /bread|loaf|loaves|croissant|muffin|bagel|roll|bun\b|baguette|pastr|danish|sourdough|quiche/i },
  { id: "sandwiches", label: "Sandwiches", re: /sandwich|\bsubs?\b|wrap|burger|bagel sandwich/i },
  { id: "desserts", label: "Desserts", re: /cake|cookie|brownie|pie\b|dessert|pudding|donut|doughnut|che\b/i },
  { id: "pasta", label: "Pasta and soup", re: /pasta|noodle|soup|ramen|pho|mac\b/i },
  { id: "produce", label: "Produce", re: /fruit|vegetable|produce|apple|banana|berries|greens/i },
  { id: "meals", label: "Meals", re: /chicken|pizza|rice|meal|plate|bowl|roast|beef|pork|curry|box/i },
];

export function categoryOf(itemName: string): CategoryId {
  return CATEGORIES.find((c) => c.re.test(itemName))?.id ?? "other";
}

export function categoryLabel(id: CategoryId): string {
  return CATEGORIES.find((c) => c.id === id)?.label ?? "Other";
}

const paths: Record<string, React.ReactNode> = {
  all: <path d="M4 4h6v6H4V4Zm10 0h6v6h-6V4ZM4 14h6v6H4v-6Zm10 0h6v6h-6v-6Z" />,
  bakery: <path d="M4 14c0-4 3-8 8-8s8 4 8 8c0 2-1 3-3 3H7c-2 0-3-1-3-3Zm5-6 2 5m3-5-2 5m-5 4v2m10-2v2" />,
  sandwiches: <path d="M4 10c0-3 3-5 8-5s8 2 8 5H4Zm0 3h16M5 16h14l-1 3H6l-1-3Z" />,
  pasta: <path d="M3 11h18a9 9 0 0 1-18 0Zm5-7c0 2 2 2 2 4m4-4c0 2 2 2 2 4" />,
  desserts: <path d="M6 12a6 6 0 0 1 12 0M5 12h14l-2 8H7l-2-8Zm7-9v3M9 15v2m3-2v2m3-2v2" />,
  meals: <path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 21V3c-2 1-3.5 4-3.5 8H17" />,
  produce: <path d="M3 12h18a9 9 0 0 1-18 0Zm4-2c1-3 3-5 6-5m-1 5c0-3 2-4 5-4" />,
  other: <path d="M4 10h16v10H4V10Zm-1-4h18v4H3V6Z" />,
};

export function CategoryIcon({ id }: { id: string }) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[id] ?? paths.all}
    </svg>
  );
}
