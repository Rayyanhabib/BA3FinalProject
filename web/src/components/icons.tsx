import type { IconName } from "@/lib/brand";

// Our own simple line icons (24px grid, drawn for this project).
const PATHS: Record<IconName | "bell" | "user" | "menu" | "back" | "plus" | "close" | "utensils" | "grid", string> = {
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm9 16-4-4",
  heart: "M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z",
  cart: "M4 5h2l2 10h9l2-7H7M10 19.5h.01M16 19.5h.01",
  receipt: "M6 3h12v18l-3-2-3 2-3-2-3 2V3Zm3 5h6M9 12h6",
  store: "M4 9l1-5h14l1 5M4 9c0 1.7 1.3 3 3 3s3-1.3 3-3c0 1.7 1.3 3 3 3s3-1.3 3-3c0 1.7 1.3 3 3 3M5 12v8h14v-8M10 20v-4h4v4",
  settings: "M4 7h10m4 0h2M4 17h2m4 0h10M16 4v6M8 14v6",
  home: "M4 11 12 4l8 7v9H5v-9Zm5 9v-6h6v6",
  tag: "M3 12V4h8l10 10-8 8L3 12Zm5-4h.01",
  chart: "M4 20V4m0 16h16M8 16v-4m4 4V8m4 8v-6",
  register: "M5 4h14v6H5V4Zm-1 6h16v10H4V10Zm4 3h2m3 0h2m-7 3h8",
  gift: "M4 10h16v10H4V10Zm-1-4h18v4H3V6Zm9 0v14M12 6c-1-3-5-3-5-1s3 1 5 1Zm0 0c1-3 5-3 5-1s-3 1-5 1Z",
  clock: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm0 4v4l3 2",
  check: "M5 12l5 5 9-10",
  bell: "M6 17V11a6 6 0 1 1 12 0v6l2 2H4l2-2Zm4 4h4",
  user: "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm-7 16c0-4 3-6 7-6s7 2 7 6",
  back: "M15 5l-7 7 7 7",
  menu: "M4 7h16M4 12h16M4 17h16",
  plus: "M12 5v14M5 12h14",
  close: "M6 6l12 12M18 6 6 18",
  utensils: "M7 3v7M4 3v5a3 3 0 0 0 6 0V3M7 11v10M17 21V3c-2.5 1.5-3.5 4.500-3.500 8H17",
  grid: "M4 4h7v7H4V4Zm9 0h7v7h-7V4ZM4 13h7v7H4v-7Zm9 0h7v7h-7v-7Z",
};

export function Icon({ name, size = 22 }: { name: IconName | "bell" | "user" | "menu" | "back" | "plus" | "close" | "utensils" | "grid"; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
