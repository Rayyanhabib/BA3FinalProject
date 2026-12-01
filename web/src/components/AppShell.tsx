import { TabNav } from "./TabNav";
import { TopBar } from "./TopBar";
import { NAV_TABS, ROLE_LABEL } from "@/lib/brand";
import type { Role } from "@/lib/types";

/** Shared layout for the three systems: top bar, left tabs (bottom bar on phones) and the page. */
export function AppShell({ role, children }: { role: Role; children: React.ReactNode }) {
  return (
    <div className={`shell shell-${role}`}>
      <TopBar role={role} />
      <div className="shell-body">
        <TabNav tabs={NAV_TABS[role]} label={ROLE_LABEL[role]} />
        <main id="main" className="main" tabIndex={-1}>
          {children}
        </main>
      </div>
    </div>
  );
}
