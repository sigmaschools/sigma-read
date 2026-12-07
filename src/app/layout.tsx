import type { Metadata } from "next";
// Compass's design tokens and the Inter typeface first, so the page's own styles read them
import "@/design/tokens.css";
import "./globals.css";
import { INLINE_SCRIPT } from "@/lib/admin-theme";

export const metadata: Metadata = {
  title: "SigmaRead",
  description: "AI-powered reading comprehension for Sigma School",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // Admin pages put their theme on <html> before anything paints (src/lib/admin-theme.ts)
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: INLINE_SCRIPT }} />
      </head>
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
