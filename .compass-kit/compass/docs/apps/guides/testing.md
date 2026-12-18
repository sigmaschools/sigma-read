---
kind: how-to
reader: developer
description: Check your app before a student sees it: the checklist, the dev tool and staging.
covers: appkit/check.go
---

# Testing your app

## In the dev tool, every time

`compass app dev` runs your app with AppBridge, the script the Mac and iPad apps inject. Before each release:

- [ ] **Launch → finish → Done** shows the XP you expect, no report problems and no *Page errors*.
- [ ] **Done partway** (before the first part is finished): no `part` report, 0 XP, and the next launch owes the same parts.
- [ ] **Parts**: with `a,b` in *Plan step's parts*, the app runs exactly `a` then `b`, without asking.
- [ ] **Next day**: the record comes back, and only due parts are owed. When no part is due, the panel says Compass would skip the app.
- [ ] **Start over**: a new learner works.
- [ ] **Unreadable record**: a garbage `compass_state` starts the learner fresh.
- [ ] **End screen**: *Signals* says the end screen is showing only on the real end screen.
- [ ] **Narrow and wide**: the app works at the size of an iPad held either way (resize the window).

## Your own logic, in plain tests

Keep the logic that decides things (what to ask today, how a record changes) in a script apart from the page. With Node's test runner, load the helper and your script into a `vm` context, since neither is a module:

```js
const ctx = vm.createContext({ URL }); // no document: reports are returned, not written
for (const f of ["compass-app.js", "logic.js"]) vm.runInContext(fs.readFileSync(f, "utf8"), ctx);
const compass = ctx.CompassApp.launch({ url: "https://app.test/?compass_parts=addition&compass_today=2026-11-10" });
const report = compass.finishPart({ part: "addition", items: [{ prompt: "3 + 4", answer: "7", correct: true }] });
```

`CompassApp.addDays` and `daysBetween` walk a learner through weeks in milliseconds.

## In your CI: `compass app check`

`compass app check` needs no browser. It checks `compass.json` against the registry schema and the helper's version. With `--reports`, it also checks a JSON list of the reports your tests produced, with the messages Compass would list. Collect what `finishPart` and `saveState` return and write the file once the tests end:

```js
const reports = []; // push each report your tests get back
test.after(() => {
  fs.mkdirSync("test/out", { recursive: true });
  fs.writeFileSync("test/out/reports.json", JSON.stringify(reports));
});
```

```sh
compass app check . --reports test/out/reports.json
```

## Sound

A browser plays sound only after the learner taps the page, so an app that speaks opens on a Start button and says on screen when the device has no voice. Testing an app that listens: [Voice](voice.md#test-it).

## What the dev tool cannot show

- **The model's review** of a real session's recording. Your `part` reports outrank it, so an app that reports every part gets the XP the dev tool shows.
- **The real shells** run AppBridge in an isolated script context. Never touch `compassAppBridge` from your code.

## On staging

A Compass admin adds your app to staging. [Hire a robostudent](robostudents.md) for taps and typing. For sound, pen or a tablet, the admin puts it in a test learner's plan: use that learner's device, never a real student's, and read the session's `appReports` and `reportProblems`.
