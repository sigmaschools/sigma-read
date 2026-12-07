/**
 * The admin pages' theme. Student pages are always light; admin pages follow the device
 * (data-adaptive-theme on <html>, read by src/design/tokens.css) unless the admin picks
 * Light or Dark, which is kept on this device under STORAGE_KEY.
 */
export const STORAGE_KEY = "sigmaread-theme";
export const CHOICES = ["auto", "light", "dark"] as const;
export type ThemeChoice = (typeof CHOICES)[number];

export function readChoice(stored: string | null | undefined): ThemeChoice {
  return stored === "light" || stored === "dark" ? stored : "auto";
}

/** What <html> carries for a choice: adaptive always, an explicit theme only for Light or Dark */
export function rootAttributes(choice: ThemeChoice): { adaptive: true; theme: "light" | "dark" | null } {
  return { adaptive: true, theme: choice === "auto" ? null : choice };
}

/** Puts an admin choice on <html>, before the first paint when run from the inline script */
export function applyAdminTheme(root: HTMLElement, choice: ThemeChoice) {
  const a = rootAttributes(choice);
  root.setAttribute("data-adaptive-theme", "");
  if (a.theme) root.setAttribute("data-theme", a.theme);
  else root.removeAttribute("data-theme");
}

/** Back to a student's light page: neither attribute */
export function clearAdminTheme(root: HTMLElement) {
  root.removeAttribute("data-adaptive-theme");
  root.removeAttribute("data-theme");
}

/**
 * Runs in the root layout's <head>, before anything paints: an admin page gets its theme (so a
 * dark device never flashes a white admin page), any other page gets neither attribute.
 * Moves between pages inside the app are handled by AdminTheme and StudentTheme.
 */
export const INLINE_SCRIPT =
  `try{var r=document.documentElement,p=location.pathname;if(p==="/admin"||p.indexOf("/admin/")===0){` +
  `var t=localStorage.getItem(${JSON.stringify(STORAGE_KEY)});r.setAttribute("data-adaptive-theme","");` +
  `if(t==="light"||t==="dark")r.setAttribute("data-theme",t);else r.removeAttribute("data-theme")}` +
  `else{r.removeAttribute("data-adaptive-theme");r.removeAttribute("data-theme")}}catch(e){}`;
