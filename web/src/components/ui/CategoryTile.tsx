/**
 * Tall rounded category tile (76 x 96 px): icon above a small label. `active` fills it with the role color.
 * Put tiles in `<div className="category-row">` (horizontal scroll, hidden scrollbar, 12 px gap).
 */
export function CategoryTile({
  label,
  icon,
  active = false,
  onClick,
}: {
  label: string;
  icon: React.ReactNode;
  active?: boolean;
  onClick?: () => void;
}) {
  return (
    <button type="button" className="category-tile" aria-pressed={active} onClick={onClick}>
      <span className="category-tile-icon" aria-hidden="true">
        {icon}
      </span>
      <span className="category-tile-label">{label}</span>
    </button>
  );
}
