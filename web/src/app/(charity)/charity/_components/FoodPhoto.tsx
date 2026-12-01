import { altFor, type FoodImage } from "@/lib/images";
import styles from "./charity.module.css";

/** Photo with a fixed aspect ratio so the layout does not jump while it loads. Decorative unless `describe`. */
export function FoodPhoto({ image, describe = false }: { image: FoodImage; describe?: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={styles.photo}
      src={image.path}
      alt={describe ? altFor(image) : ""}
      width={image.width}
      height={image.height}
      loading="lazy"
      style={{ backgroundColor: image.color }}
    />
  );
}
