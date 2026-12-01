import { Logo } from "@/components/Logo";
import { Star } from "@/components/ui/Star";
import { SLOGAN } from "@/lib/brand";
import { RoleChooser } from "./(auth)/_components/RoleChooser";
import styles from "./(auth)/_components/RoleChooser.module.css";

export default function Home() {
  return (
    <div className="auth-shell">
      <main id="main" className={styles.main} tabIndex={-1}>
        <div className={styles.top}>
          <Star kind="burst8" color="var(--shopper-2)" size={44} className={styles.starLeft} />
          <Logo size={44} />
          <Star kind="star9" color="var(--store-2)" size={36} className={styles.starRight} />
        </div>
        <p className={`script ${styles.slogan}`}>{SLOGAN}</p>
        <h1 className={styles.title}>Who are you?</h1>
        <RoleChooser />
      </main>
    </div>
  );
}
