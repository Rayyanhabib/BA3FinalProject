import { TabNav } from "./TabNav";
import { TopBar } from "./TopBar";
import { ROLE_LABEL } from "@/lib/brand";
import type { Role } from "@/lib/types";

/** Shared layout for the three systems: top bar, left tabs (bottom bar on phones) and the page. */
export function AppShell({
  role,
  children,
  search,
}: {
  role: Role;
  children: React.ReactNode;
  /** Optional search (for example a `SearchCombobox`) shown in the top bar between the logo and the icons. */
  search?: React.ReactNode;
}) {
  return (
    <div className={`shell shell-${role}`} data-role={role}>
      <TopBar role={role} search={search} />
      <div className="shell-body">
        <TabNav role={role} label={ROLE_LABEL[role]} />
        <main id="main" className="main" tabIndex={-1}>
          {children}
        </main>
      </div>
    </div>
  );
}
