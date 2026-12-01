import Link from "next/link";
import { Icon } from "../icons";

/**
 * Section title on the left (700), optional small "See all" link, and two round 36px arrow buttons on the right
 * for carousels (shown when `onPrev` or `onNext` is given). Use it above a `Carousel`, or let `Carousel` render it
 * with its own `title`.
 */
export function SectionHeader({
  title,
  seeAllHref,
  onPrev,
  onNext,
  canPrev = true,
  canNext = true,
}: {
  title: string;
  seeAllHref?: string;
  onPrev?: () => void;
  onNext?: () => void;
  canPrev?: boolean;
  canNext?: boolean;
}) {
  const arrows = Boolean(onPrev || onNext);
  return (
    <div className="section-header">
      <div className="section-header-main">
        <h2>{title}</h2>
        {seeAllHref && (
          <Link href={seeAllHref} className="section-see-all">
            See all
          </Link>
        )}
      </div>
      {arrows && (
        <div className="section-arrows">
          <button type="button" className="round-arrow" aria-label={`Previous ${title}`} onClick={onPrev} disabled={!canPrev}>
            <Icon name="back" size={18} />
          </button>
          <button type="button" className="round-arrow" aria-label={`Next ${title}`} onClick={onNext} disabled={!canNext}>
            <span style={{ display: "grid", transform: "scaleX(-1)" }}>
              <Icon name="back" size={18} />
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
