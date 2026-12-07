import AdminShell from "@/components/AdminShell";
import CompassGate from "@/components/CompassGate";
import { INLINE_SCRIPT } from "@/lib/admin-theme";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {/* Admin pages follow the device's light or dark, or the admin's choice, from the first paint */}
      <script dangerouslySetInnerHTML={{ __html: INLINE_SCRIPT }} />
      {/* Compass Admin opens these pages with an adult's note (app contract 1.2); the gate signs the admin in first */}
      <CompassGate kind="admin">
        <AdminShell>{children}</AdminShell>
      </CompassGate>
    </>
  );
}
