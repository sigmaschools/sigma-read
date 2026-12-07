"use client";

import { useState, useEffect, useLayoutEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { applyAdminTheme, CHOICES, clearAdminTheme, readChoice, STORAGE_KEY, type ThemeChoice } from "@/lib/admin-theme";

const choiceLabels: Record<ThemeChoice, string> = { auto: "Auto", light: "Light", dark: "Dark" };

const navItems = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/content", label: "Content" },
  { href: "/admin/articles", label: "Articles" },
  { href: "/admin/reports", label: "Reports" },
  { href: "/admin/students", label: "Students" },
  { href: "/admin/metrics", label: "Metrics" },
];

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const [adminName, setAdminName] = useState("");
  const router = useRouter();
  const pathname = usePathname();
  const [theme, setTheme] = useState<ThemeChoice>("auto");

  // The script in the root layout set this already on a full load; this sets it after a move from
  // another page, and leaving the admin pages takes it off, both before the next paint
  useLayoutEffect(() => {
    let stored: string | null = null;
    try { stored = localStorage.getItem(STORAGE_KEY); } catch {}
    const choice = readChoice(stored);
    setTheme(choice);
    applyAdminTheme(document.documentElement, choice);
    return () => clearAdminTheme(document.documentElement);
  }, []);

  function chooseTheme(choice: ThemeChoice) {
    setTheme(choice);
    try {
      if (choice === "auto") localStorage.removeItem(STORAGE_KEY);
      else localStorage.setItem(STORAGE_KEY, choice);
    } catch {}
    applyAdminTheme(document.documentElement, choice);
  }

  useEffect(() => {
    fetch("/api/auth/me").then(r => r.json()).then(data => {
      if (data.role !== "admin") router.push("/open-from-compass");
      else setAdminName(data.name || "Admin");
    }).catch(() => router.push("/open-from-compass"));
  }, []);

  async function handleSignOut() {
    // Back to where the admin came from: Compass Admin, when the server knows where it is
    // If the request fails the admin is still signed in, so stay on the page instead of looking signed out
    const res = await fetch("/api/auth/logout", { method: "POST" }).catch(() => null);
    if (!res?.ok) return;
    const back = await res.json().then((b: { compassAdmin?: string | null }) => b.compassAdmin || null, () => null);
    window.location.assign(back || "/open-from-compass");
  }

  return (
    <div className="flex min-h-screen">
      {/* Sidebar: a quiet rail, like Compass's own admin */}
      <aside className="w-56 bg-[var(--surface)] border-r border-[var(--border)] flex flex-col">
        <div className="px-5 py-4 border-b border-[var(--border)]">
          <h1 className="text-lg font-semibold tracking-tight">SigmaRead</h1>
          <p className="text-xs text-[var(--muted)] mt-0.5">Admin</p>
        </div>
        <nav className="flex-1 py-3 px-2 space-y-0.5">
          {navItems.map(item => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={pathname === item.href ? "page" : undefined}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition ${
                pathname === item.href
                  ? "bg-[var(--c-quiet)] text-[var(--fg)] font-semibold"
                  : "text-[var(--muted)] hover:text-[var(--fg)] hover:bg-[var(--c-quiet)]"
              }`}
            >
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>
        <div className="px-5 py-4 border-t border-[var(--border)]">
          <div role="radiogroup" aria-label="Theme" className="flex gap-1 mb-3 p-0.5 rounded-full bg-[var(--c-quiet)]">
            {CHOICES.map(c => (
              <button
                key={c}
                role="radio"
                aria-checked={theme === c}
                onClick={() => chooseTheme(c)}
                className={`flex-1 text-xs py-1 rounded-full transition ${
                  theme === c ? "bg-[var(--surface)] text-[var(--fg)] font-semibold shadow-sm" : "text-[var(--muted)] hover:text-[var(--fg)]"
                }`}
              >
                {choiceLabels[c]}
              </button>
            ))}
          </div>
          <p className="text-sm text-[var(--fg)] mb-2">{adminName}</p>
          <button onClick={handleSignOut} className="text-xs text-[var(--muted)] hover:text-[var(--fg)] transition">Sign out</button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 bg-[var(--bg)]">{children}</main>
    </div>
  );
}
