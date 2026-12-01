"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, errorMessage } from "@/lib/api";
import type { Role } from "@/lib/brand";
import { Button, ErrorMessage } from "@/components/ui";
import { DEMO_ACCOUNTS, DEMO_PASSCODE, ROLE_META, homeFor } from "../_demo";
import styles from "./auth.module.css";

/** One-tap sign-in as this role's demo account, for the video. Labeled as demo. */
export function DemoSignIn({ role }: { role: Role }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const account = DEMO_ACCOUNTS.find((a) => a.role === role) ?? DEMO_ACCOUNTS[0];

  async function signIn() {
    setBusy(true);
    setError("");
    try {
      const { user } = await api.auth.login({ role: account.role, display_name: account.display_name, passcode: DEMO_PASSCODE });
      router.push(homeFor(user.role));
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="demo-signin" className={`card card-soft ${styles.demo}`}>
      <h2 id="demo-signin" className={styles.demoTitle}>
        Just looking around?
      </h2>
      <p>
        Open the demo {ROLE_META[role].label.toLowerCase()} account ({account.display_name}). It holds made-up data, and the
        passcode <code>{DEMO_PASSCODE}</code> is not a real credential.
      </p>
      {error && <ErrorMessage message={error} />}
      <Button variant="secondary" block disabled={busy} onClick={signIn}>
        {busy ? "Opening..." : `Try the demo ${ROLE_META[role].label.toLowerCase()}`}
      </Button>
    </section>
  );
}
