"use client";

import Link from "next/link";
import { Icon } from "@/components/icons";
import { LOGIN_PATH, type Role } from "@/lib/brand";
import { ROLE_META } from "../_demo";
import styles from "./RoleChooser.module.css";

const ROLES: Role[] = ["shopper", "store", "charity"];

/** Three big buttons. Tapping one washes the screen in that role's color, then opens its sign-in page. */
export function RoleChooser() {
  return (
    <>
      <div className={styles.grid}>
        {ROLES.map((role) => (
          <Link
            key={role}
            href={`${LOGIN_PATH}?role=${role}`}
            data-role={role}
            className={styles.card}
          >
            <span className={styles.bubble}>
              <Icon name={ROLE_META[role].icon} size={32} />
            </span>
            <span className={styles.text}>
              <span className={styles.name}>
                {ROLE_META[role].label}
              </span>
              <span className={styles.desc}>{ROLE_META[role].line}</span>
            </span>
            <span className={styles.go} aria-hidden="true">
              <Icon name="back" size={22} />
            </span>
          </Link>
        ))}
      </div>
    </>
  );
}
