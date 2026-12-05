import localFont from "next/font/local";
import { CompassLevelReport } from "@/components/CompassReport";
import CompassGate from "@/components/CompassGate";

// Jost, Compass's own student typeface (SIL Open Font License 1.1, fonts/OFL.txt), so Sigma Read
// looks like the rest of Compass. Same file Compass's shell carries.
const jost = localFont({
  src: "./fonts/jost-latin.woff2",
  weight: "400 700",
  display: "swap",
  fallback: ["-apple-system", "SF Pro Text", "Segoe UI", "system-ui", "sans-serif"],
});

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return (
    // student-ui: Compass's student design tokens (globals.css), light mode only
    <div className={`student-ui ${jost.className}`}>
      {/* Compass signs the student in from the profile note it opened the page with (app contract 1.1) */}
      <CompassGate>
        {children}
        {/* Compass reads the student's Lexile level from this hidden block (app contract 0.2, 2.2) */}
        <CompassLevelReport />
      </CompassGate>
    </div>
  );
}
