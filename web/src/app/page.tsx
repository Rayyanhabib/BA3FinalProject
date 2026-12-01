import Link from "next/link";
import { Logo } from "@/components/Logo";
import { Card } from "@/components/ui";
import { LIMITS_PATH, LOGIN_PATH, NAV_TABS, ROLE_LABEL, type Role } from "@/lib/brand";

const SYSTEMS: { role: Role; text: string; roadmap?: string }[] = [
  { role: "shopper", text: "Find discounted surplus food from nearby stores, reserve it and collect it before closing.", roadmap: "Delivery: coming soon" },
  { role: "store", text: "List surplus, see the demand forecast and hand unsold food to charities." },
  { role: "charity", text: "See offers of unsold food and accept a pickup time.", roadmap: "Delivery: roadmap" },
];

export default function Home() {
  return (
    <div className="auth-shell">
      <header className="auth-top">
        <Logo />
      </header>
      <main id="main" className="landing" tabIndex={-1}>
        <h1>Three separate systems, one demo</h1>
        <p className="lead">
          This is a student prototype. Everything on screen is demo data. Pick a system to open it.
        </p>
        <div className="landing-grid">
          {SYSTEMS.map(({ role, text, roadmap }) => (
            <Card key={role} title={`${ROLE_LABEL[role]} system`}>
              <p>{text}</p>
              {roadmap && <p className="muted">{roadmap}</p>}
              <p>
                <Link className="btn btn-primary" href={NAV_TABS[role][0].href}>
                  Open {ROLE_LABEL[role].toLowerCase()} system
                </Link>
              </p>
            </Card>
          ))}
        </div>
        <p className="muted">
          <Link href={LOGIN_PATH}>Sign in</Link> · <Link href={LIMITS_PATH}>Limits and honesty</Link>
        </p>
      </main>
    </div>
  );
}
