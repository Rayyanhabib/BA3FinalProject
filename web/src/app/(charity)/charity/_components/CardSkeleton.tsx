import { Skeleton } from "@/components/ui";

/** Placeholder with the same fixed slots as a listing card, shown while data loads. */
export function CardSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="listing-grid" aria-busy="true" aria-label="Loading">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="lcard">
          <div style={{ aspectRatio: "4 / 3" }}>
            <Skeleton height="100%" radius="var(--r-photo)" />
          </div>
          <Skeleton height={20} width="75%" />
          <Skeleton height={14} width="50%" />
          <Skeleton height={16} width="40%" />
          <Skeleton height={28} width="30%" />
        </div>
      ))}
    </div>
  );
}
