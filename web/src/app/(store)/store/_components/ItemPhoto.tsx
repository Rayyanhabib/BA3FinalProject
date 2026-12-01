import { altFor, type FoodImage } from "@/lib/images";
import styles from "./store.module.css";

/** Photo with a fixed aspect ratio so the layout does not jump while it loads. Decorative by default. */
export function ItemPhoto({ image, className = "", describe = false }: { image: FoodImage; className?: string; describe?: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={`${styles.photo} ${className}`.trim()}
      src={image.path}
      alt={describe ? altFor(image) : ""}
      width={image.width}
      height={image.height}
      loading="lazy"
      style={{ backgroundColor: image.color }}
    />
  );
}
