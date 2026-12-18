---
kind: how-to
reader: developer
description: Split a visit into parts, report each one, and let Compass show the end screen.
---

# Parts and finishing

## Run exactly the parts you are given

When `compass.parts` is set, your app **must** run exactly those parts, in that order, without asking the student to choose, and **should** show which are left. When it is `null` (outside a plan, or a plan that names no parts), run your usual flow, and let it follow your own record: when nothing is due, say when the next work comes and report nothing.

```js
const compass = CompassApp.launch();
const parts = compass.parts ?? defaultParts();
```

Your app decides what each name means; Compass only compares names, so keep them stable. Renaming `"set-1"` makes yesterday's finished part look new.

You may mix the parts in one set when interleaving is the point (a review that mixes operations). Every listed part still runs in full, and each is reported when its last question is answered.

## Report a part once, when it is fully finished

```js
compass.finishPart({
  part: "set-1",
  title: "Words ending in -tion",   // optional: shown in the work log instead of the part's name
  items,                            // [{ prompt, answer, correct, ms }]: one per question, in order
  seconds: (Date.now() - started) / 1000,
});
```

- `correct` and `wrong` are counted from `items` when you leave them out.
- Report it the moment the last question is answered, before any "well done" screen: a student may stop at any time.
- Never report a part stopped partway. Compass takes a reported part as finished.
- The helper ignores a second report of the same part in one visit.

Send `items` even though XP needs only the counts: they show a guide which questions were missed. Leave `items` out for a part with no questions; the helper throws on an empty list.

## The end screen

When everything listed is finished, show an end screen, and make the entry's `doneWhen` match it and nothing else:

```json
"doneWhen": { "selector": "#finished" }
```

`{ "urlPattern": "/done$" }` works for an end-of-activity address. Compass keeps the screen up briefly, then moves on by itself. Without an end screen Compass has to ask the student whether they finished, so an app with no natural end (a reading app) shows one when the day's work is done.

## When things go wrong

| Symptom in the dev tool | Cause |
| --- | --- |
| No report appears | The report was written before `<body>` existed, or the block's `type` is not `application/json` |
| "not JSON: Compass never sees this block" | The text inside the block doesn't parse. Use the helper, or `JSON.stringify` |
| `at /status: value must be "finished"` | Only finished parts are reported |
| The end screen never shows as "showing" | `doneWhen.selector` doesn't match an element that is visible on the end screen |
| The same part reported twice with different counts | Compass keeps the first. Report once |
