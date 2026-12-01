/** Permanent banner. Rendered by the root layout, so it is on every page and cannot be dismissed. */
export function DemoBanner() {
  return (
    <div className="demo-banner" role="note">
      <strong>Demo data.</strong> Stores, items, orders and donations are made up. Payment is a demo label and the register feed is a prototype.
    </div>
  );
}
