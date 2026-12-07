import { CompassLevelReport } from "@/components/CompassReport";
import CompassGate from "@/components/CompassGate";
import StudentTheme from "@/components/StudentTheme";

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return (
    // student-ui: Compass's student design (globals.css, src/design/tokens.css), light only
    <div className="student-ui">
      <StudentTheme />
      {/* Compass signs the student in from the profile note it opened the page with (app contract 1.1) */}
      <CompassGate>
        {children}
        {/* Compass reads the student's Lexile level from this hidden block (app contract 0.2, 2.2) */}
        <CompassLevelReport />
      </CompassGate>
    </div>
  );
}
