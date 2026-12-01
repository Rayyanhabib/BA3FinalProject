import Link from "next/link";
import { Logo } from "@/components/Logo";
import { LIMITS_PATH } from "@/lib/brand";
import { RoleChooser } from "./(auth)/_components/RoleChooser";
import styles from "./(auth)/_components/RoleChooser.module.css";

export default function Home() {
  return (
    <div className="auth-shell">
      <header className="auth-top">
        <Logo />
      </header>
      <main id="main" className={styles.main} tabIndex={-1}>
        <div className={`${styles.intro} enter`}>
          <h1 className={styles.title}>Who are you?</h1>
          <p className={styles.lead}>Good food from nearby stores, before it goes to waste. Pick your side to start.</p>
        </div>
        <RoleChooser />
        <p className={styles.more}>
          <span>Student prototype, made-up data.</span>
          <Link href={LIMITS_PATH}>Limits and honesty</Link>
        </p>
      </main>
    </div>
  );
}
