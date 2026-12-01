"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { api, ApiError, errorMessage } from "@/lib/api";
import { LOGIN_PATH, ROLE_LABEL } from "@/lib/brand";
import type { Role, SignupBody } from "@/lib/types";
import { Button, ErrorMessage } from "@/components/ui";
import { DEMO_PASSCODE, DISTRICTS, STORE_CATEGORIES, homeFor, isRole } from "../_demo";

const ROLES: Role[] = ["shopper", "store", "charity"];
type Errors = Record<string, string>;

function Field({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {hint && !error && (
        <p className="muted" style={{ margin: ".25rem 0 0", fontSize: ".9rem" }}>
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-err`} className="field-error">
          {error}
        </p>
      )}
    </div>
  );
}

export function SignupForm() {
  const router = useRouter();
  const param = useSearchParams().get("role");
  const [role, setRole] = useState<Role>(isRole(param) ? param : "shopper");
  const [v, setV] = useState({
    name: "",
    passcode: "",
    storeName: "",
    orgName: "",
    district: DISTRICTS[0],
    category: STORE_CATEGORIES[0].value,
    closing: "21:00",
    needs: "",
  });
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (key: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setV((prev) => ({ ...prev, [key]: e.target.value }));
  const a11y = (id: string) => ({
    id,
    "aria-invalid": !!errors[id],
    "aria-describedby": errors[id] ? `${id}-err` : undefined,
  });

  function validate(): Errors {
    const e: Errors = {};
    if (role !== "charity" && !v.name.trim()) e.name = "Enter a name. Use a made-up one.";
    if (role === "store" && !v.storeName.trim()) e.storeName = "Enter a store name.";
    if (role === "charity" && !v.orgName.trim()) e.orgName = "Enter the organization name.";
    if (role !== "shopper" && !v.district) e.district = "Choose a district.";
    if (role === "store" && !v.closing) e.closing = "Enter the closing time.";
    if (v.passcode.length < 6) e.passcode = "The passcode needs at least 6 characters.";
    return e;
  }

  async function onSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    const errs = validate();
    setErrors(errs);
    setFormError("");
    if (Object.keys(errs).length) return;
    let body: SignupBody;
    if (role === "shopper") {
      body = { role, display_name: v.name.trim(), passcode: v.passcode };
    } else if (role === "store") {
      body = {
        role,
        display_name: v.name.trim(),
        passcode: v.passcode,
        store: { name: v.storeName.trim(), district: v.district, category: v.category, closing_time: v.closing },
      };
    } else {
      body = {
        role,
        display_name: v.orgName.trim(),
        passcode: v.passcode,
        charity: { name: v.orgName.trim(), district: v.district, needs: v.needs.trim() },
      };
    }
    setBusy(true);
    try {
      const { user } = await api.auth.signup(body);
      router.push(homeFor(user.role));
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setFormError("That name is already taken for this role. Choose another name.");
      } else {
        setFormError(errorMessage(err));
      }
      setBusy(false);
    }
  }

  return (
    <div style={{ display: "grid", gap: "1.25rem" }}>
      <div>
        <h1>Create a demo account</h1>
        <div
          role="note"
          style={{
            background: "var(--amber-100)",
            color: "var(--amber-900)",
            border: "1px solid var(--amber-400)",
            borderRadius: "var(--radius)",
            padding: ".75rem 1rem",
          }}
        >
          <strong>This is a demo.</strong> Do not enter a real email, phone number or personal data. Use made-up names. Any
          passcode of 6 or more characters works, for example <code>{DEMO_PASSCODE}</code>. It is not a real credential.
        </div>
      </div>
      <form onSubmit={onSubmit} noValidate className="card">
        {formError && <ErrorMessage message={formError} />}
        <div className="field">
          <label htmlFor="signup-role">I am a</label>
          <select
            id="signup-role"
            value={role}
            onChange={(e) => {
              setRole(e.target.value as Role);
              setErrors({});
            }}
          >
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABEL[r]}
              </option>
            ))}
          </select>
        </div>

        {role !== "charity" && (
          <Field id="name" label="Your name or nickname (made up)" error={errors.name}>
            <input type="text" autoComplete="off" value={v.name} onChange={set("name")} {...a11y("name")} />
          </Field>
        )}
        {role === "store" && (
          <Field id="storeName" label="Store name" error={errors.storeName}>
            <input type="text" autoComplete="off" value={v.storeName} onChange={set("storeName")} {...a11y("storeName")} />
          </Field>
        )}
        {role === "charity" && (
          <Field id="orgName" label="Organization name" error={errors.orgName} hint="You also sign in with this name.">
            <input type="text" autoComplete="off" value={v.orgName} onChange={set("orgName")} {...a11y("orgName")} />
          </Field>
        )}
        {role !== "shopper" && (
          <Field id="district" label="District" error={errors.district}>
            <select value={v.district} onChange={set("district")} {...a11y("district")}>
              {DISTRICTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </Field>
        )}
        {role === "store" && (
          <>
            <Field id="category" label="Category">
              <select id="category" value={v.category} onChange={set("category")}>
                {STORE_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field
              id="closing"
              label="Closing time"
              error={errors.closing}
              hint="New stores start in manual mode. You can connect a register feed later."
            >
              <input type="time" value={v.closing} onChange={set("closing")} {...a11y("closing")} />
            </Field>
          </>
        )}
        {role === "charity" && (
          <Field id="needs" label="What you can use (optional)">
            <input
              id="needs"
              type="text"
              autoComplete="off"
              value={v.needs}
              onChange={set("needs")}
              placeholder="for example bread, cooked meals"
            />
          </Field>
        )}
        <Field id="passcode" label="Passcode" error={errors.passcode} hint="At least 6 characters. Do not reuse a real password.">
          <input type="password" autoComplete="new-password" value={v.passcode} onChange={set("passcode")} {...a11y("passcode")} />
        </Field>
        <Button type="submit" disabled={busy}>
          {busy ? "Creating..." : `Create ${ROLE_LABEL[role].toLowerCase()} account`}
        </Button>
      </form>
      <p className="muted">
        Already have an account? <Link href={LOGIN_PATH}>Sign in</Link> · <Link href="/">Back to start</Link>
      </p>
    </div>
  );
}
