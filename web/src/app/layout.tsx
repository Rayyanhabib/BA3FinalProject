import type { Metadata, Viewport } from "next";
import { Playpen_Sans, Playwrite_US_Modern } from "next/font/google";
import { Footer } from "@/components/Footer";
import { Providers } from "@/components/Providers";
import { SignedInRedirect } from "@/components/SignedInRedirect";
import { BRAND_NAME } from "@/lib/brand";
import "./globals.css";

// Playpen Sans carries nearly all text (weights 300-800). Playwrite US Modern is only for short taglines and notes.
const body = Playpen_Sans({
  subsets: ["latin"],
  weight: "variable",
  variable: "--font-body-loaded",
  display: "swap",
  fallback: ["Trebuchet MS", "system-ui", "sans-serif"],
});
const script = Playwrite_US_Modern({
  weight: "variable",
  variable: "--font-script-loaded",
  display: "swap",
  fallback: ["Playpen Sans", "cursive"],
});

export const metadata: Metadata = {
  title: { default: BRAND_NAME, template: `%s | ${BRAND_NAME}` },
  description: "Good for your wallet, great for the planet. Reserve fresh food from nearby stores before closing.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#FBF6EE",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${body.variable} ${script.variable}`} suppressHydrationWarning>
      <body suppressHydrationWarning>
        <a href="#main" className="skip-link">
          Skip to main content
        </a>
        <Providers>
          <SignedInRedirect />
          {children}
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
