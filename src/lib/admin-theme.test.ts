import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { applyAdminTheme, clearAdminTheme, INLINE_SCRIPT, readChoice, rootAttributes, STORAGE_KEY } from "./admin-theme";

// A stand-in for <html>: only the attribute calls the helpers use
function fakeRoot() {
  const attrs = new Map<string, string>();
  return {
    attrs,
    setAttribute: (k: string, v: string) => void attrs.set(k, v),
    removeAttribute: (k: string) => void attrs.delete(k),
    getAttribute: (k: string) => attrs.get(k) ?? null,
  } as unknown as HTMLElement & { attrs: Map<string, string> };
}

{
  assert.equal(readChoice(null), "auto");
  assert.equal(readChoice("dark"), "dark");
  assert.equal(readChoice("light"), "light");
  assert.equal(readChoice("Dark"), "auto", "anything else stays with the device");
  assert.deepEqual(rootAttributes("auto"), { adaptive: true, theme: null });
}

{
  const r = fakeRoot();
  applyAdminTheme(r, "dark");
  assert.deepEqual([...r.attrs.entries()].sort(), [["data-adaptive-theme", ""], ["data-theme", "dark"]]);
  applyAdminTheme(r, "auto");
  assert.deepEqual([...r.attrs.entries()], [["data-adaptive-theme", ""]], "Auto drops an earlier explicit theme");
  clearAdminTheme(r);
  assert.equal(r.attrs.size, 0, "a student page carries neither attribute, so tokens.css keeps it light");
}

{
  // The head script: on an admin page it does what applyAdminTheme does for each stored value;
  // on any other page it takes both attributes off, whatever was there
  const run = (pathname: string, stored: string | null, r: HTMLElement) => {
    const store = { getItem: (k: string) => (k === STORAGE_KEY ? stored : null) };
    new Function("document", "localStorage", "location", INLINE_SCRIPT)({ documentElement: r }, store, { pathname });
  };
  for (const stored of [null, "light", "dark", "nonsense"]) {
    const r = fakeRoot();
    run("/admin/students", stored, r);
    const want = fakeRoot();
    applyAdminTheme(want, readChoice(stored));
    assert.deepEqual([...r.attrs.entries()].sort(), [...want.attrs.entries()].sort(), `admin, stored ${stored}`);

    for (const path of ["/student", "/administrator", "/admin-old", "/"]) {
      const s = fakeRoot();
      applyAdminTheme(s, "dark");
      run(path, stored, s);
      assert.equal(s.attrs.size, 0, `${path} carries neither attribute, stored ${stored}`);
    }
    const bare = fakeRoot();
    run("/admin", stored, bare);
    assert.ok(bare.attrs.has("data-adaptive-theme"), "/admin itself is an admin page");
  }
}

{
  // Student pages stay light. tokens.css is light unless <html> carries data-adaptive-theme or
  // data-theme, and the student layout clears both before paint on every move into it.
  const tokens = readFileSync(new URL("../design/tokens.css", import.meta.url), "utf8");
  const darkSelectors = [...tokens.matchAll(/^\s*(:root[^{]*)\{/gm)].map(m => m[1].trim()).filter(sel => sel !== ":root");
  assert.ok(darkSelectors.length > 0);
  for (const sel of darkSelectors) assert.match(sel, /data-(adaptive-theme|theme)/, `${sel} needs an attribute the student page never has`);
  const layout = readFileSync(new URL("../app/student/layout.tsx", import.meta.url), "utf8");
  assert.match(layout, /<StudentTheme \/>/, "the student layout renders the guard");
  const guard = readFileSync(new URL("../components/StudentTheme.tsx", import.meta.url), "utf8");
  assert.match(guard, /useLayoutEffect\(\(\) => clearAdminTheme\(document\.documentElement\)/, "the guard clears before paint");
  const adminTheme = readFileSync(new URL("../components/AdminTheme.tsx", import.meta.url), "utf8");
  assert.match(adminTheme, /useLayoutEffect\(\(\) => \{[\s\S]*?return \(\) => clearAdminTheme/, "leaving the admin pages clears before paint");
  const adminLayout = readFileSync(new URL("../app/admin/layout.tsx", import.meta.url), "utf8");
  assert.ok(adminLayout.indexOf("<AdminTheme />") >= 0 && adminLayout.indexOf("<AdminTheme />") < adminLayout.indexOf("<CompassGate"), "the admin theme sits outside the sign-in gate");

  const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
  assert.doesNotMatch(css, /--[a-z-]+:\s*#/, "no page colour is a raw hex: each reads a token");
  for (const name of css.matchAll(/var\((--c-[a-z0-9-]+)/g)) {
    assert.ok(tokens.includes(`${name[1]}:`), `${name[1]} is defined in tokens.css`);
  }
}

console.log("admin-theme: ok");
