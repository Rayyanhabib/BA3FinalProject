// Line icons for the category tiles: 24px, ink, 2px stroke, rounded caps.
const paths: Record<string, React.ReactNode> = {
  all: <path d="M4 4h6v6H4V4Zm10 0h6v6h-6V4ZM4 14h6v6H4v-6Zm10 0h6v6h-6v-6Z" />,
  deals: <path d="M3 12V4h8l10 10-8 8L3 12Zm5-4h.01" />,
  combos: <path d="M4 10h16v10H4V10Zm-1-4h18v4H3V6Zm9 0v14M12 6c-1-3-5-3-5-1s3 1 5 1Zm0 0c1-3 5-3 5-1s-3 1-5 1Z" />,
  breakfast: <path d="M3 18h18M6 18a6 6 0 0 1 12 0M12 5v3M4.5 9.5l2 2M19.5 9.5l-2 2" />,
  lunch: <path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 21V3c-2 1-3.5 4-3.5 8H17" />,
  dinner: <path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5Z" />,
  desserts: <path d="M6 12a6 6 0 0 1 12 0M5 12h14l-2 8H7l-2-8Zm7-9v3M9 15v2m3-2v2m3-2v2" />,
  bakery: <path d="M4 14c0-4 3-8 8-8s8 4 8 8c0 2-1 3-3 3H7c-2 0-3-1-3-3Zm5-6 2 5m3-5-2 5m-5 4v2m10-2v2" />,
  sandwiches: <path d="M4 10c0-3 3-5 8-5s8 2 8 5H4Zm0 3h16M5 16h14l-1 3H6l-1-3Z" />,
  pasta: <path d="M3 11h18a9 9 0 0 1-18 0Zm5-7c0 2 2 2 2 4m4-4c0 2 2 2 2 4" />,
  hot: <path d="M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-6 1-9Z" />,
  rice: <path d="M3 12h18a9 9 0 0 1-18 0Zm4-3c0-2 2-4 5-4s5 2 5 4" />,
  salads: <path d="M3 12h18a9 9 0 0 1-18 0Zm4-2c1-3 3-5 6-5m-1 5c0-3 2-4 5-4" />,
};

const BY_ID: Record<string, string> = {
  all: "all",
  deals: "deals",
  combos: "combos",
  breakfast: "breakfast",
  lunch: "lunch",
  dinner: "dinner",
  desserts: "desserts",
  "type:bread": "bakery",
  "type:sticky": "sandwiches",
  "type:noodle": "pasta",
  "type:rice": "hot",
  "type:salad": "salads",
};

/** Icon for a tag id from `tagsFor` (the "All" tile uses id "all"). */
export function TagIcon({ id }: { id: string }) {
  const shape = paths[BY_ID[id] ?? "all"];
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {shape}
    </svg>
  );
}
