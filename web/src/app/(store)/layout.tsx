import { AppShell } from "@/components/AppShell";
import { RoleGuard } from "@/components/RoleGuard";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell role="store">
      <RoleGuard role="store">{children}</RoleGuard>
    </AppShell>
  );
}
