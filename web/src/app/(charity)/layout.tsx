import { AppShell } from "@/components/AppShell";
import { RoleGuard } from "@/components/RoleGuard";
import { NotificationPanel } from "./charity/_components/NotificationPanel";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell role="charity">
      <RoleGuard role="charity">{children}</RoleGuard>
      <NotificationPanel />
    </AppShell>
  );
}
