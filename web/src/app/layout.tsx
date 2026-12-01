import type { Metadata, Viewport } from "next";
import { SignedInRedirect } from "@/components/SignedInRedirect";
import { DemoBanner } from "@/components/DemoBanner";
import { BRAND_NAME } from "@/lib/brand";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: `${BRAND_NAME} (demo)`, template: `%s | ${BRAND_NAME} (demo)` },
  description: "Student prototype: surplus fresh food from nearby stores, with demo data only.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a href="#main" className="skip-link">
          Skip to main content
        </a>
        <DemoBanner />
        <SignedInRedirect />
        {children}
      </body>
    </html>
  );
}
