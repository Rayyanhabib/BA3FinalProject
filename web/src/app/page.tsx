import Link from "next/link";
import { Logo } from "@/components/Logo";
import { Card } from "@/components/ui";
import { LIMITS_PATH, LOGIN_PATH, ROLE_LABEL, SIGNUP_PATH, type Role } from "@/lib/brand";

const SYSTEMS: { role: Role; title: string; text: string; roadmap?: string }[] = [
  {
    role: "shopper",
    title: "I am a shopper",
    text: "Find discounted surplus food from nearby stores, reserve it and collect it before closing.",
    roadmap: "Delivery: coming soon",
  },
  {
    role: "store",
    title: "I am a store",
    text: "List surplus food, see the demand forecast and hand unsold food to charities.",
  },
  {
    role: "charity",
    title: "I am a charity",
    text: "See offers of unsold food and accept a pickup time.",
    roadmap: "Delivery: roadmap",
  },
];

export default function Home() {
  return (
    <div className="auth-shell">
      <header className="auth-top">
        <Logo />
      </header>
      <main id="main" className="landing" tabIndex={-1}>
        <h1>Good food from nearby stores, before it goes to waste</h1>
        <p className="lead">
          Stores list freshly prepared food that is left near closing time, and shoppers reserve it at a lower price. Food that
          is still unsold can be offered to charities.
        </p>
        <p className="muted">This is a student prototype. All data is demo data.</p>
        <div className="landing-grid">
          {SYSTEMS.map(({ role, title, text, roadmap }) => (
            <Card key={role} title={title}>
              <p>{text}</p>
              {roadmap && <p className="muted">{roadmap}</p>}
              <p style={{ display: "grid", gap: ".5rem", margin: 0 }}>
                <Link className="btn btn-primary" href={`${SIGNUP_PATH}?role=${role}`}>
                  Create {ROLE_LABEL[role].toLowerCase()} demo account
                </Link>
                <Link className="btn btn-secondary" href={LOGIN_PATH}>
                  Sign in
                </Link>
              </p>
            </Card>
          ))}
        </div>
        <p className="muted">
          Presenting? <Link href={LOGIN_PATH}>Open the demo accounts</Link> · <Link href={LIMITS_PATH}>Limits and honesty</Link>
        </p>
      </main>
    </div>
  );
}
