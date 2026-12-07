"use client";

import { useLayoutEffect } from "react";
import { clearAdminTheme } from "@/lib/admin-theme";

/**
 * Keeps a student page light: takes the admin theme off <html> before the first paint, for the
 * moves inside the app (an admin viewing as a student) that the root layout's script never sees.
 */
export default function StudentTheme() {
  useLayoutEffect(() => clearAdminTheme(document.documentElement), []);
  return null;
}
