"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, errorMessage } from "@/lib/api";
import type { Role } from "@/lib/brand";
import { ErrorMessage } from "@/components/ui";
import { DEMO_ACCOUNTS, DEMO_PASSCODE, homeFor } from "../_demo";
import styles from "./auth.module.css";

/** A small, quiet link that opens this role's example account in one tap. */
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
    <div className={styles.demo}>
      {error && <ErrorMessage message={error} />}
      <button type="button" className={styles.quiet} disabled={busy} onClick={signIn}>
        {busy ? "Opening..." : "Try an example account"}
      </button>
    </div>
  );
}
