import Link from "next/link";
import { Icon } from "@/components/icons";
import type { Role } from "@/lib/brand";
import styles from "./auth.module.css";

/** Top of sign-in and sign-up: a way back to the chooser, a small role tag and the one heading. */
export function RoleBand({ role, eyebrow, title, text }: { role: Role; eyebrow: string; title: string; text?: string }) {
  void role;
  return (
    <>
      <Link href="/" className={styles.back}>
        <Icon name="back" size={20} />
        Change role
      </Link>
      <div className={styles.head}>
        <p className={styles.eyebrow}>{eyebrow}</p>
        <h1 id="page-title">{title}</h1>
        {text && <p className={styles.headText}>{text}</p>}
      </div>
    </>
  );
}
