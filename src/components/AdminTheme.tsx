"use client";

import { useLayoutEffect } from "react";
import { applyAdminTheme, clearAdminTheme, readChoice, STORAGE_KEY } from "@/lib/admin-theme";

/**
 * Puts the admin theme on <html> before the first paint after a move into the admin pages (the
 * root layout's script covers a full load), and takes it off when leaving them. It sits outside
 * the sign-in gate, so the gate's own screens are themed too.
 */
export default function AdminTheme() {
  useLayoutEffect(() => {
    let stored: string | null = null;
    try { stored = localStorage.getItem(STORAGE_KEY); } catch {}
    applyAdminTheme(document.documentElement, readChoice(stored));
    return () => clearAdminTheme(document.documentElement);
  }, []);
  return null;
}
