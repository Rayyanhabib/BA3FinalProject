"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { api, ApiError, errorMessage } from "@/lib/api";
import { SIGNUP_PATH } from "@/lib/brand";
import { Button, ErrorMessage, Skeleton } from "@/components/ui";
import { DemoSignIn } from "../_components/DemoSignIn";
import { Field, PasscodeInput } from "../_components/Field";
import { RoleBand } from "../_components/RoleBand";
import styles from "../_components/auth.module.css";
import { ROLE_META, homeFor, isRole } from "../_demo";

export function LoginForm() {
  const router = useRouter();
  const param = useSearchParams().get("role");
  const role = isRole(param) ? param : null;
  const [name, setName] = useState("");
  const [passcode, setPasscode] = useState("");
  const [errors, setErrors] = useState<{ name?: string; passcode?: string }>({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  // No role chosen (an old link): start at the chooser.
  useEffect(() => {
    if (!role) router.replace("/");
  }, [role, router]);
  if (!role) return <Skeleton height={200} radius="var(--r-xl)" />;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!role) return;
    const next: typeof errors = {};
    if (!name.trim()) next.name = "Type the name you signed up with.";
    if (!passcode) next.passcode = "Type your passcode.";
    setErrors(next);
    setFormError("");
    if (Object.keys(next).length) return;
    setBusy(true);
    try {
      const { user } = await api.auth.login({ role, display_name: name.trim(), passcode });
      router.push(homeFor(user.role));
    } catch (err) {
      setFormError(
        err instanceof ApiError && err.status === 401
          ? "That name and passcode do not match. Check them and try again, or open the demo account below."
          : errorMessage(err),
      );
      setBusy(false);
    }
  }

  const label = ROLE_META[role].label.toLowerCase();
  return (
    <div data-role={role} className={`${styles.wrap} stagger`}>
      <div>
        <RoleBand role={role} eyebrow={ROLE_META[role].label} title="Sign in" text={ROLE_META[role].line} />
      </div>
      <form onSubmit={onSubmit} noValidate className={`card ${styles.form}`}>
        {formError && <ErrorMessage message={formError} />}
        <Field id="login-name" label="Account name" error={errors.name}>
          <input
            id="login-name"
            type="text"
            autoComplete="username"
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={!!errors.name}
            aria-describedby={errors.name ? "login-name-err" : undefined}
          />
        </Field>
        <Field id="login-pass" label="Passcode" error={errors.passcode}>
          <PasscodeInput id="login-pass" value={passcode} onChange={setPasscode} invalid={!!errors.passcode} autoComplete="current-password" />
        </Field>
        <div className={styles.actions}>
          <Button type="submit" block disabled={busy}>
            {busy ? "Signing in..." : "Sign in"}
          </Button>
        </div>
      </form>
      <div className={styles.switch}>
        <p>New {label}?</p>
        <Button variant="secondary" block href={`${SIGNUP_PATH}?role=${role}`}>
          Create a {label} account
        </Button>
      </div>
      <DemoSignIn role={role} />
      <p className={styles.note}>
        Demo sign-in: no email or phone number, and nothing here is real data. <Link href="/">Change role</Link>
      </p>
    </div>
  );
}
