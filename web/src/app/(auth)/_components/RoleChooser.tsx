import Link from "next/link";
import { Icon } from "@/components/icons";
import { LOGIN_PATH, type Role } from "@/lib/brand";
import { ROLE_META } from "../_demo";
import styles from "./RoleChooser.module.css";

const ROLES: Role[] = ["shopper", "store", "charity"];

/** Three full-width cards, one per row, each in its role color. The whole card is the button. */
export function RoleChooser() {
  return (
    <div className={styles.stack}>
      {ROLES.map((role) => (
        <Link key={role} href={`${LOGIN_PATH}?role=${role}`} data-role={role} className={styles.card}>
          <span className={styles.text}>
            <span className={styles.name}>{ROLE_META[role].label}</span>
            <span className={styles.desc}>{ROLE_META[role].line}</span>
          </span>
          <span className={styles.go} aria-hidden="true">
            <Icon name="back" size={26} />
          </span>
        </Link>
      ))}
    </div>
  );
}
