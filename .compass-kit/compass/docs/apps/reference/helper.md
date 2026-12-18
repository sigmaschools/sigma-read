---
kind: reference
reader: developer
description: Every function in compass-app.js, the helper each app page loads.
covers: appkit/compass-app.js
---

# `compass-app.js` reference

The optional browser helper, for app contract 1 (major version 1). It is one file of a few KB with no dependencies, and it makes no network calls and uses no storage. `compass app init` copies it into a new app, and `compass app helper` prints it. Include it with a `<script>` tag before your own code.

Outside Compass (opened straight in a browser), everything still works: there are no parts, no record and no profile, `today` is the device's date, and reports are written as usual. Loaded with no page at all (in a test, with no `document`), the report functions check and return each report without writing anything, so a test can collect them.

## `CompassApp.launch(options?)`

Reads the launch parameters and returns the app's handle. Call it once.

| Option | Meaning |
| --- | --- |
| `appVersion` | Your app's version or build, added to every report |
| `url` | The address to read instead of `location.href` (for tests) |

| Property | Value |
| --- | --- |
| `inCompass` | `true` when Compass launched the page |
| `contract` | `"1"`, or `null` outside Compass |
| `parts` | The parts to run, in order, or `null` for your usual flow |
| `state` | The record you last saved for this learner, or `null` |
| `today` | The learner's day, `YYYY-MM-DD` |
| `profile` | Who the student is and what Compass knows about them (`id`, `name`, `grade`, `levels`, `testScores`, `interests`, `recentWork`, `goal`), or `null`. First-party apps only. Read from the note after `#` without checking its signature; see [Knowing the student](../guides/student.md) |
| `profileToken` | The signed note itself, or `null`. Send it to your server and check it there before trusting it |

## `finishPart({ part, title?, correct?, wrong?, seconds?, items?, xp? })`

Writes a `part` report for a fully finished part. `items` is `[{ prompt, answer, correct, ms? }]`, one per question in the order asked; other fields the contract names for an item, such as `id` and `skill` (section 2.5; see [Teaching skills from the knowledge graph](../guides/skills.md)) or `voice` and `heard` for an answer said aloud (section 15), are kept as you give them. `correct` and `wrong` are counted from `items` when you leave them out. `xp`, a number from 0 to 10,000, is the Compass XP the part earned when your app works it out; a first-party app's figure is taken as reported, and without it the registry's `xp` rule applies ([XP and the work log](../guides/xp.md)). It returns the report it wrote, as an object. A second call for the same part in one visit is ignored and returns `null`. The helper throws, and logs to the console, when the report would break the contract; nothing is written then, so make sure your app still reaches its end screen.

## `saveState(data, due?)`

Writes the `state` report, replacing the previous one in the page. `data` is a string of at most 8,000 characters. `due` maps a part name to the `YYYY-MM-DD` day it is next needed. Returns the report it wrote. `reportLevel` does the same.

## `reportLevel({ subject?, scale, value, course?, setAt, history? })`

Writes the `level` report, replacing the previous one. `scale` is `"lexile"` or `"course"`. Keep it on every screen where the learner's level shows.

## Day helpers

| Function | Returns |
| --- | --- |
| `CompassApp.addDays("2026-11-30", 1)` | `"2026-12-01"` |
| `CompassApp.daysBetween("2026-11-10", "2026-11-17")` | `7` |
| `CompassApp.isoDay(date)` | A `Date`'s local day as `YYYY-MM-DD` |

## Without the helper

Write the blocks yourself. Escape `<` so text in a report can't end the block:

```js
const block = document.createElement("script");
block.type = "application/json";
block.setAttribute("data-compass-report", "");
block.textContent = JSON.stringify(report).replace(/</g, "\\u003c");
document.body.appendChild(block);
```
