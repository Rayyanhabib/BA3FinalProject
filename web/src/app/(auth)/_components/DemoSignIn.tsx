"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { ROLE_LABEL } from "@/lib/brand";
import { Button, ErrorMessage } from "@/components/ui";
import { DEMO_ACCOUNTS, DEMO_PASSCODE, homeFor } from "../_demo";

/** One-click sign-in as each demo account, for the video. Clearly labeled as demo. */
export function DemoSignIn() {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function signIn(account: (typeof DEMO_ACCOUNTS)[number]) {
    setBusy(account.role);
    setError("");
    try {
      const { user } = await api.auth.login({
        role: account.role,
        display_name: account.display_name,
        passcode: DEMO_PASSCODE,
      });
      router.push(homeFor(user.role));
    } catch (e) {
      setError(errorMessage(e));
      setBusy(null);
    }
  }

  return (
    <section aria-labelledby="demo-signin" className="card">
      <h2 id="demo-signin" className="card-title">
        Demo accounts
      </h2>
      <p className="muted">Demo only. These accounts hold made-up data, and the passcode is not a real credential.</p>
      {error && <ErrorMessage message={error} />}
      <div style={{ display: "grid", gap: ".5rem" }}>
        {DEMO_ACCOUNTS.map((a) => (
          <Button key={a.role} variant="secondary" disabled={busy !== null} onClick={() => signIn(a)}>
            {busy === a.role ? "Signing in..." : `Sign in as demo ${ROLE_LABEL[a.role].toLowerCase()}: ${a.display_name}`}
          </Button>
        ))}
      </div>
    </section>
  );
}
