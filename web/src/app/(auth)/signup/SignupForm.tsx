"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api, ApiError, errorMessage } from "@/lib/api";
import { LOGIN_PATH } from "@/lib/brand";
import type { Role, SignupBody } from "@/lib/types";
import { Button, ErrorMessage, Skeleton, StepHeader, SuccessCheck, useToast } from "@/components/ui";
import { Field, PasscodeInput } from "../_components/Field";
import { RoleBand } from "../_components/RoleBand";
import styles from "../_components/auth.module.css";
import { DEMO_PASSCODE, DISTRICTS, ROLE_META, STORE_CATEGORIES, homeFor, isRole } from "../_demo";

type Key = "name" | "storeName" | "orgName" | "district" | "category" | "closing" | "needs" | "passcode";
type Values = Record<Key, string>;
type Errors = Partial<Record<Key, string>>;
interface StepDef {
  label: string;
  title: string;
  fields: Key[];
}

const PASSCODE_STEP: StepDef = { label: "Passcode", title: "Choose a passcode", fields: ["passcode"] };

/** Short steps, a few fields each. The last step shows a summary and creates the account. */
const STEPS: Record<Role, StepDef[]> = {
  shopper: [
    { label: "Name", title: "What should we call you?", fields: ["name"] },
    PASSCODE_STEP,
    { label: "Confirm", title: "Ready to start?", fields: [] },
  ],
  store: [
    { label: "You", title: "Tell us about your store", fields: ["name", "storeName"] },
    { label: "Details", title: "Where and when?", fields: ["district", "category", "closing"] },
    PASSCODE_STEP,
    { label: "Confirm", title: "Ready to open your store?", fields: [] },
  ],
  charity: [
    { label: "Charity", title: "What is your organization called?", fields: ["orgName"] },
    { label: "Details", title: "Where can food reach you?", fields: ["district", "needs"] },
    PASSCODE_STEP,
    { label: "Confirm", title: "Ready to join?", fields: [] },
  ],
};

const MESSAGES: Partial<Record<Key, string>> = {
  name: "What should we call you? A made-up nickname is fine.",
  storeName: "What is your store called?",
  orgName: "What is your organization called?",
  district: "Pick the district you are in.",
  closing: "When do you usually close?",
  passcode: "Pick a passcode with at least 6 characters, for example demo1234.",
};

function check(key: Key, v: Values): string | undefined {
  if (key === "passcode") return v.passcode.length < 6 ? MESSAGES.passcode : undefined;
  if (key === "category" || key === "needs") return undefined;
  return v[key].trim() ? undefined : MESSAGES[key];
}

export function SignupForm() {
  const router = useRouter();
  const toast = useToast();
  const param = useSearchParams().get("role");
  const role = isRole(param) ? param : null;
  const [step, setStep] = useState(0);
  const [v, setV] = useState<Values>({
    name: "",
    storeName: "",
    orgName: "",
    district: DISTRICTS[0],
    category: STORE_CATEGORIES[0].value,
    closing: "21:00",
    needs: "",
    passcode: "",
  });
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const stepBox = useRef<HTMLDivElement>(null);
  const moved = useRef(false);

  // No role chosen (an old link): start at the chooser.
  useEffect(() => {
    if (!role) router.replace("/");
  }, [role, router]);

  // After Next or Back, put the cursor in the first field so a phone keyboard opens ready to type.
  useEffect(() => {
    if (!moved.current) return;
    stepBox.current?.querySelector<HTMLElement>("input, select")?.focus();
  }, [step]);

  if (!role) return <Skeleton height={200} radius="var(--r-xl)" />;
  const steps = STEPS[role];
  const def = steps[step];
  const last = step === steps.length - 1;
  const label = ROLE_META[role].label.toLowerCase();

  const set = (key: Key) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setV((prev) => ({ ...prev, [key]: e.target.value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };
  const a11y = (key: Key) => ({
    id: key,
    "aria-invalid": !!errors[key],
    "aria-describedby": errors[key] ? `${key}-err` : undefined,
  });

  function go(to: number) {
    moved.current = true;
    setFormError("");
    setStep(to);
  }

  async function create() {
    if (!role) return;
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
    setFormError("");
    try {
      const { user } = await api.auth.signup(body);
      setDone(true);
      toast.show(`Welcome, ${user.display_name}! Your account is ready.`, { tone: "success" });
      router.push(homeFor(user.role));
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setErrors({ [role === "charity" ? "orgName" : "name"]: "That name is already taken. Try another one." });
        go(0);
      } else {
        setFormError(errorMessage(err));
      }
      setBusy(false);
    }
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (last) {
      void create();
      return;
    }
    const next: Errors = {};
    for (const key of def.fields) {
      const msg = check(key, v);
      if (msg) next[key] = msg;
    }
    setErrors(next);
    if (Object.keys(next).length === 0) go(step + 1);
  }

  function field(key: Key) {
    switch (key) {
      case "name":
        return (
          <Field key={key} id="name" label={role === "store" ? "Your name or nickname" : "Name or nickname"} error={errors.name} hint="Use a made-up name. No email or phone needed.">
            <input type="text" autoComplete="off" value={v.name} onChange={set("name")} {...a11y("name")} />
          </Field>
        );
      case "storeName":
        return (
          <Field key={key} id="storeName" label="Store name" error={errors.storeName}>
            <input type="text" autoComplete="off" value={v.storeName} onChange={set("storeName")} {...a11y("storeName")} />
          </Field>
        );
      case "orgName":
        return (
          <Field key={key} id="orgName" label="Organization name" error={errors.orgName} hint="You also sign in with this name.">
            <input type="text" autoComplete="off" value={v.orgName} onChange={set("orgName")} {...a11y("orgName")} />
          </Field>
        );
      case "district":
        return (
          <Field key={key} id="district" label="District" error={errors.district}>
            <select value={v.district} onChange={set("district")} {...a11y("district")}>
              {DISTRICTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </Field>
        );
      case "category":
        return (
          <Field key={key} id="category" label="Category">
            <select value={v.category} onChange={set("category")} {...a11y("category")}>
              {STORE_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </Field>
        );
      case "closing":
        return (
          <Field key={key} id="closing" label="Closing time" error={errors.closing} hint="New stores start in manual mode. You can connect a register feed later.">
            <input type="time" value={v.closing} onChange={set("closing")} {...a11y("closing")} />
          </Field>
        );
      case "needs":
        return (
          <Field key={key} id="needs" label="What you can use (optional)">
            <input type="text" autoComplete="off" value={v.needs} onChange={set("needs")} placeholder="for example bread, cooked meals" {...a11y("needs")} />
          </Field>
        );
      case "passcode":
        return (
          <Field key={key} id="passcode" label="Passcode" error={errors.passcode} hint={`At least 6 characters. Try ${DEMO_PASSCODE}. It is a demo, so do not reuse a real password.`}>
            <PasscodeInput
              id="passcode"
              value={v.passcode}
              onChange={(value) => {
                setV((prev) => ({ ...prev, passcode: value }));
                setErrors((prev) => ({ ...prev, passcode: undefined }));
              }}
              invalid={!!errors.passcode}
              autoComplete="new-password"
            />
          </Field>
        );
    }
  }

  const summary: [string, string][] =
    role === "shopper"
      ? [["Name", v.name.trim()]]
      : role === "store"
        ? [
            ["Your name", v.name.trim()],
            ["Store", v.storeName.trim()],
            ["District", v.district],
            ["Category", STORE_CATEGORIES.find((c) => c.value === v.category)?.label ?? v.category],
            ["Closes at", v.closing],
          ]
        : [
            ["Organization", v.orgName.trim()],
            ["District", v.district],
            ["Can use", v.needs.trim() || "Not set"],
          ];

  return (
    <div data-role={role} className={styles.wrap}>
      <div>
        <RoleBand role={role} eyebrow={`${ROLE_META[role].label} sign-up`} title={done ? "You are in!" : def.title} />
      </div>
      <StepHeader steps={steps.map((s) => s.label)} current={done ? steps.length : step} />
      {done ? (
        <div className={`${styles.done} card pop-in`} role="status">
          <SuccessCheck />
          <h2>Account created</h2>
          <p>Taking you to your {label} home...</p>
        </div>
      ) : (
        <form onSubmit={onSubmit} noValidate className={`card ${styles.form}`}>
          <div ref={stepBox} key={step} className="enter">
            {formError && <ErrorMessage message={formError} />}
            {last ? (
              <dl className={styles.summary}>
                {summary.map(([k, val]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{val}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              def.fields.map(field)
            )}
          </div>
          <div className={styles.row}>
            {step > 0 && (
              <Button variant="secondary" disabled={busy} onClick={() => go(step - 1)}>
                Back
              </Button>
            )}
            <Button type="submit" disabled={busy}>
              {last ? (busy ? "Creating..." : "Create my account") : "Next"}
            </Button>
          </div>
        </form>
      )}
      <p className={styles.note}>
        Demo sign-up: made-up names only, no email or phone, nothing is real data. Already have an account?{" "}
        <Link href={`${LOGIN_PATH}?role=${role}`}>Sign in</Link>
      </p>
    </div>
  );
}
