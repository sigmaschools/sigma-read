import type { Metadata } from "next";
// Compass's design tokens and the Inter typeface first, so the page's own styles read them
import "@/design/tokens.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "SigmaRead",
  description: "AI-powered reading comprehension for Sigma School",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // Admin pages put their theme on <html> before React loads (admin/layout.tsx)
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
