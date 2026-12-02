import { StatusChip } from "@/components/ui";
import { FoodPhoto } from "./FoodPhoto";
import { photoFor } from "./photo";
import type { Donation } from "@/lib/types";
import styles from "./charity.module.css";

/** One pickup as a compact row. The pickup time is the largest text; tapping it opens the pickup panel. */
export function PickupRow({ d, when, chip, onOpen }: { d: Donation; when: string; chip?: string; onOpen: () => void }) {
  return (
    <li>
      <button type="button" className={styles.rowBtn} onClick={onOpen} aria-label={`${when}, ${d.quantity} × ${d.item_name}`}>
        <span className={styles.rowThumb}>
          <FoodPhoto image={photoFor(d.item_name, d.id)} />
        </span>
        <span className={styles.rowBody}>
          <span className={styles.when}>{when}</span>
          <span className={styles.what}>
            {d.quantity} × {d.item_name}
          </span>
          <span>
            <StatusChip status={d.status} label={chip} />
          </span>
        </span>
      </button>
    </li>
  );
}
