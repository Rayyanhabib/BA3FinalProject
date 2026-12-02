import { Suspense } from "react";
import { AppShell } from "@/components/AppShell";
import { RoleGuard } from "@/components/RoleGuard";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell role="store">
      <RoleGuard role="store">
        <Suspense fallback={null}>{children}</Suspense>
      </RoleGuard>
    </AppShell>
  );
}
