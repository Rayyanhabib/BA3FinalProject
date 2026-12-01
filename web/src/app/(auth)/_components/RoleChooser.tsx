"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { LOGIN_PATH, type Role } from "@/lib/brand";
import { ROLE_META } from "../_demo";
import styles from "./RoleChooser.module.css";

const ROLES: Role[] = ["shopper", "store", "charity"];

/** Three big buttons. Tapping one washes the screen in that role's color, then opens its sign-in page. */
export function RoleChooser() {
  const router = useRouter();
  const [picked, setPicked] = useState<{ role: Role; x: number; y: number } | null>(null);
  const busy = useRef(false);

  function pick(e: React.MouseEvent<HTMLAnchorElement>, role: Role) {
    // Let ctrl-click and middle-click open a new tab as usual.
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    if (busy.current) return;
    busy.current = true;
    const box = e.currentTarget.getBoundingClientRect();
    const x = e.clientX || box.left + box.width / 2;
    const y = e.clientY || box.top + box.height / 2;
    setPicked({ role, x, y });
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.setTimeout(() => router.push(`${LOGIN_PATH}?role=${role}`), reduce ? 0 : 280);
  }

  return (
    <>
      <div className={`${styles.grid} stagger`}>
        {ROLES.map((role) => (
          <Link
            key={role}
            href={`${LOGIN_PATH}?role=${role}`}
            data-role={role}
            className={styles.card}
            onClick={(e) => pick(e, role)}
            onMouseEnter={() => router.prefetch(`${LOGIN_PATH}?role=${role}`)}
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
      {picked && (
        <div
          className={styles.wash}
          data-role={picked.role}
          style={{ "--x": `${picked.x}px`, "--y": `${picked.y}px` } as React.CSSProperties}
          role="status"
        >
          <span className={styles.washIcon} aria-hidden="true">
            <Icon name={ROLE_META[picked.role].icon} size={36} />
          </span>
          <span>{ROLE_META[picked.role].label}</span>
        </div>
      )}
    </>
  );
}
