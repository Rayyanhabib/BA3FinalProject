import Link from "next/link";
import { DiscountSticker } from "./DiscountSticker";
import { useAddFeedback } from "./useAddFeedback";

/**
 * The one card for food listings (shopper, store and charity pages). Slots never move:
 * photo (4:3), name, shop, warning row (reserved height), then price left and round add button right.
 * Every card is paper with an ink outline; the background turns `--role-2` on hover, focus and `selected`.
 * Put cards in `<div className="listing-grid">` so they share one height.
 * Strings are shown as given; format money before passing it (for example "$4.50").
 */
export function ListingCard({
  photo,
  photoAlt = "",
  name,
  shop,
  warning,
  price,
  comparePrice,
  discountLabel,
  onAdd,
  addLabel,
  href,
  meta,
  selected,
  onOpen,
}: {
  /** Photo URL. Without one the frame shows its role color. */
  photo?: string;
  photoAlt?: string;
  name: string;
  shop: string;
  /** Red heads-up such as "Only 2 left". Leave empty to keep the row blank but reserved. */
  warning?: string;
  /** Current price, already formatted. */
  price: string;
  /** Original price, already formatted. Shown struck through. */
  comparePrice?: string;
  /** Sticker text such as "-50%". */
  discountLabel?: string;
  /** Shows the round + button when set. */
  onAdd?: () => void;
  /** Accessible name for the + button. Defaults to "Add NAME". */
  addLabel?: string;
  /** Makes the whole card a link (the + button stays separate). */
  href?: string;
  /** Small role-colored line in the warning row when there is no warning (for example "Pickup 5 to 6 pm"). */
  meta?: string;
  /** Marks the card as chosen: it takes the role-colored background like hover does. */
  selected?: boolean;
  /** Makes the whole card a button (Enter and Space work) that opens a panel. The + button does not trigger it. Wins over `href`. */
  onOpen?: () => void;
}) {
  const { added, flash } = useAddFeedback();
  return (
    <article
      className={`lcard${onOpen ? " card-open" : ""}`}
      data-selected={selected ? "true" : undefined}
      {...(onOpen
        ? {
            role: "button",
            tabIndex: 0,
            "aria-label": name,
            onClick: onOpen,
            onKeyDown: (e: React.KeyboardEvent) => {
              if (e.target !== e.currentTarget) return;
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onOpen();
              }
            },
          }
        : {})}
    >
      <div className="lcard-photo">
        {photo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt={photoAlt} loading="lazy" />
        )}
        {discountLabel && <DiscountSticker label={discountLabel} />}
      </div>
      <h3 className="lcard-name" title={name}>
        {href && !onOpen ? <Link href={href}>{name}</Link> : name}
      </h3>
      <p className="lcard-shop" title={shop}>
        {shop}
      </p>
      {warning ? (
        <p className="lcard-warn">{warning}</p>
      ) : meta ? (
        <p className="lcard-meta">{meta}</p>
      ) : (
        <p className="lcard-warn" aria-hidden="true" />
      )}
      <div className="lcard-bottom">
        <p className="lcard-price" style={{ margin: 0 }}>
          <b>{price}</b>
          {comparePrice && (
            <s>
              <span className="sr-only">Was </span>
              {comparePrice}
            </s>
          )}
        </p>
        {onAdd && (
          <button type="button" className="lcard-add" onClick={(e) => {
              e.stopPropagation();
              onAdd();
              flash();
            }}
            onKeyDown={(e) => e.stopPropagation()}
            data-added={added ? "true" : undefined}
            aria-label={addLabel ?? `Add ${name}`}
          >
            <span className="add-glyph" aria-hidden="true">+</span>
            <svg className="add-check" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12l5 5 9-10" />
            </svg>
          </button>
        )}
      </div>
    </article>
  );
}
