"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { ROLE_LABEL, SIGNUP_PATH } from "@/lib/brand";
import type { Role } from "@/lib/types";
import { Button, ErrorMessage } from "@/components/ui";
import { DemoSignIn } from "../_components/DemoSignIn";
import { homeFor } from "../_demo";

const ROLES: Role[] = ["shopper", "store", "charity"];

export function LoginForm() {
  const router = useRouter();
  const [role, setRole] = useState<Role>("shopper");
  const [name, setName] = useState("");
  const [passcode, setPasscode] = useState("");
  const [errors, setErrors] = useState<{ name?: string; passcode?: string }>({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const next: typeof errors = {};
    if (!name.trim()) next.name = "Enter the name on your account.";
    if (!passcode) next.passcode = "Enter your passcode.";
    setErrors(next);
    setFormError("");
    if (Object.keys(next).length) return;
    setBusy(true);
    try {
      const { user } = await api.auth.login({ role, display_name: name.trim(), passcode });
      router.push(homeFor(user.role));
    } catch (err) {
      setFormError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <div style={{ display: "grid", gap: "1.25rem" }}>
      <div>
        <h1>Sign in</h1>
        <p className="lead">This is a demo. There is no email or phone number, and nothing here is real data.</p>
      </div>
      <form onSubmit={onSubmit} noValidate className="card">
        {formError && <ErrorMessage message={formError} />}
        <div className="field">
          <label htmlFor="login-role">I am a</label>
          <select id="login-role" value={role} onChange={(e) => setRole(e.target.value as Role)}>
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABEL[r]}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="login-name">Account name</label>
          <input
            id="login-name"
            type="text"
            autoComplete="username"
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={!!errors.name}
            aria-describedby={errors.name ? "login-name-err" : undefined}
          />
          {errors.name && (
            <p id="login-name-err" className="field-error">
              {errors.name}
            </p>
          )}
        </div>
        <div className="field">
          <label htmlFor="login-pass">Passcode</label>
          <input
            id="login-pass"
            type="password"
            autoComplete="current-password"
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
            aria-invalid={!!errors.passcode}
            aria-describedby={errors.passcode ? "login-pass-err" : undefined}
          />
          {errors.passcode && (
            <p id="login-pass-err" className="field-error">
              {errors.passcode}
            </p>
          )}
        </div>
        <Button type="submit" disabled={busy}>
          {busy ? "Signing in..." : "Sign in"}
        </Button>
      </form>
      <DemoSignIn />
      <p className="muted">
        New here? <Link href={SIGNUP_PATH}>Create a demo account</Link> · <Link href="/">Back to start</Link>
      </p>
    </div>
  );
}
