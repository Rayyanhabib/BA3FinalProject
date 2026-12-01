import { Skeleton } from "@/components/ui";
import styles from "./charity.module.css";

/** Placeholder shaped like a request card, shown while data loads. */
export function CardSkeleton({ count = 2 }: { count?: number }) {
  return (
    <div className={styles.cards} aria-busy="true" aria-label="Loading">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={styles.card}>
          <Skeleton height={168} radius={0} />
          <div className={styles.cardBody}>
            <Skeleton height={24} width="70%" />
            <Skeleton height={16} width="50%" />
            <Skeleton height={44} radius={999} />
          </div>
        </div>
      ))}
    </div>
  );
}
