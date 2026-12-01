import { AppShell } from "@/components/AppShell";
import { RoleGuard } from "@/components/RoleGuard";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell role="shopper">
      <RoleGuard role="shopper">{children}</RoleGuard>
    </AppShell>
  );
}
