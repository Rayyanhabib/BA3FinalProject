import Link from "next/link";
import { Icon } from "@/components/icons";
import type { Role } from "@/lib/brand";
import { ROLE_META } from "../_demo";
import styles from "./auth.module.css";

/** Top of the sign-in and sign-up pages: a way back to the role chooser, then a band in the role's color with the one big heading. */
export function RoleBand({ role, eyebrow, title, text }: { role: Role; eyebrow: string; title: string; text?: string }) {
  return (
    <>
      <div className={styles.top}>
        <Link href="/" className={styles.back}>
          <Icon name="back" size={20} />
          Change role
        </Link>
      </div>
      <section className={`${styles.band} enter`} aria-labelledby="page-title">
        <div className={styles.bandBody}>
          <div className={styles.bubble} aria-hidden="true">
            <Icon name={ROLE_META[role].icon} size={28} />
          </div>
          <p className={styles.eyebrow}>{eyebrow}</p>
          <h1 id="page-title">{title}</h1>
          {text && <p className={styles.bandText}>{text}</p>}
        </div>
      </section>
    </>
  );
}
