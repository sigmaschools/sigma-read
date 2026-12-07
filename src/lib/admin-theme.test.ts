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
  // The inline script does what applyAdminTheme does, for each stored value
  for (const stored of [null, "light", "dark", "nonsense"]) {
    const r = fakeRoot();
    const store = { getItem: (k: string) => (k === STORAGE_KEY ? stored : null) };
    new Function("document", "localStorage", INLINE_SCRIPT)({ documentElement: r }, store);
    const want = fakeRoot();
    applyAdminTheme(want, readChoice(stored));
    assert.deepEqual([...r.attrs.entries()].sort(), [...want.attrs.entries()].sort(), `stored ${stored}`);
  }
}

{
  // Student pages stay light: the stylesheet gives .student-ui color-scheme light, and nothing
  // outside the admin pages sets the adaptive attribute.
  const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
  assert.match(css, /\.student-ui \{\s*color-scheme: light;/);
  assert.doesNotMatch(css, /--[a-z-]+:\s*#/, "no page colour is a raw hex: each reads a token");
  const tokens = readFileSync(new URL("../design/tokens.css", import.meta.url), "utf8");
  assert.match(tokens, /:root\[data-adaptive-theme\]/);
  for (const name of css.matchAll(/var\((--c-[a-z0-9-]+)/g)) {
    assert.ok(tokens.includes(`${name[1]}:`), `${name[1]} is defined in tokens.css`);
  }
}

console.log("admin-theme: ok");
