import { Star } from "./Star";

/**
 * Tilted 8-point sticker, top right of the parent. The parent must be `position: relative` (the ListingCard photo is).
 * `label` is the text such as "-50%" or "FREE".
 */
export function DiscountSticker({ label, size = 68 }: { label: string; size?: number }) {
  return (
    <span className="sticker" style={{ width: size, height: size }}>
      <Star kind="burst8" color="var(--role)" size={size} />
      <b>{label}</b>
    </span>
  );
}
