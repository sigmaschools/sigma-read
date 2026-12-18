---
kind: how-to
reader: developer
description: How Compass turns the work your app reports into XP, how a first-party app may report its own XP, and what an XP is worth.
---

# XP and the work log

XP is Compass's one measure of work done well, the same in every app, so a student has one daily target. It is earned for results, never for time.

## What an XP is worth

One published standard, however the XP is earned:

- About 2 XP for 4 focused minutes, like the existing apps.
- Full XP for mastery, less for getting close, nothing well below: a reward for any finished work can be gamed by rushing.
- Never for time.

## Let the registry rule decide

Without figures, the `xp` rule in the app's registry entry turns finished parts, with their right and wrong answers, into XP:

```json
"xp": {
  "unit": "set",
  "rate": 2,
  "scoreBands": [{ "fromPercent": 85, "share": 1 }, { "fromPercent": 70, "share": 0.5 }]
}
```

| A finished part scored | Earns, with the bands above |
| --- | --- |
| 85 % or more | the full rate (2 XP) |
| 70 to 84 % | half (1 XP) |
| under 70 % | nothing |
| with no right or wrong answers | the full rate |

Each part is scored on its own. Without `scoreBands`, every finished part earns the full rate. The admin who adds your entry sees every app's rates.

## Or report the XP yourself

A first-party app may put `xp`, a number from 0 to 10,000, on a finished `part` or `comprehension` report:

```js
compass.finishPart({ part: "set-1", items, xp: 2 });
```

Compass takes it exactly as reported, with no rate or bands. A unit without it earns by the rule (nothing with no rule). A figure outside that range is not a figure (it is listed as a report problem and the unit earns by the rule): the range exists so a broken app cannot break a student's screens, not to limit a working one. Keep to the standard above; Compass does not enforce it. Details: [app contract](../../../APP-CONTRACT.md), section 9.

## Mastery is not XP

XP is work done well today, not proof of learning. If your app tracks mastery, base it on unassisted success on a later day, kept in your own record.

## The work log

Every finished part joins one row in the student's work log, under the XP chart. The row shows the parts' titles (`title`, or the part name), the right and wrong answers summed, the time, and the parts' XP. After **Done**, the dev tool shows the row exactly as the server builds it.

## Other XP units

- `"unit": "xp"` is for a third-party app that shows its own XP on screen, which Compass reads.
- An app without `part` reports earns the rate once for each finished completion. Prefer `part` reports: they are exact.
