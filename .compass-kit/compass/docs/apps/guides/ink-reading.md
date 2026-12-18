---
kind: how-to
reader: developer
description: Ask Compass what a student wrote, see how sure the reading is, and mark the page.
covers: appkit/ink/
---

# Reading and marking ink

Once a student has written with [ink](ink.md), you can ask Compass what they wrote, and point at the page to give feedback.

## Read one answer

```js
const r = await ink.read("answer", { note: compass.profileToken, kind: "digit" });
if (r.status === "sure") check(r.text);
else if (r.status === "unsure") askWhichOne([r.text, ...r.alternatives]);
else letThemType(); // unavailable
```

- `note` is the student's note as the helper gives it: it tells Compass who the student is.
- `kind` is `digit`, `letter`, `word`, `number`, `working`, `text` or `sketch`. For `working`, `context` is the problem (`"38 × 4"`), never the answer you expect.
- `sure`: mark it as you would a typed answer.
- `unsure`: ask the student which they meant, or to type it. Never mark an unsure reading wrong.
- `unavailable`: `reason` says why. Let the student type or tap, as for any answer that can be written.

It never fails: it resolves within about 16 seconds (20 for a sketch), usually about three. A digit or letter is also read by a small reader inside the page; `device: "alone"` answers from it in milliseconds when it is sure. The [reference](../reference/ink.md) says exactly when each reader decides.

Read when the student says they are done, not after every stroke: a read costs Compass money. Asking again about unchanged ink is free. A student may ask about 30 reads a minute and 300 a day, and each school has a daily budget; past them the answer is `unavailable`.

## Read the whole page

Working ends up beside a problem, not only in a box. Ink written on a problem is that problem's, and ink beside one goes to the nearest problem within about an inch and a half. `ink.read(problem)` reads one problem's ink; `ink.readAll()` reads every piece:

```html
<div data-compass-problem="m1" data-compass-context="38 × 4">38 × 4</div>
```

```js
const all = await ink.readAll({ note: compass.profileToken, kind: "working", keys: ["m1", "m2"] });
```

`clear(problem)` also clears the working beside it; `clear()` on a writing area clears only the area.

## Mark the page

`ink.mark(target, { type, label })` draws in purple, a colour the student's ink never has. You say what to mark; the kit keeps it in place as the page moves:

```js
ink.mark({ problem: "place", text: "7" }, { type: "circle", label: "tens" });
ink.mark({ ink: "m1" }, { type: "tick", label: "152" }); // the student's own working
```

A mark is not ink: it is not kept and the student cannot erase it. `clearMarks()` removes them all.

## A model to copy

The ink check at `/ink/try/` on any Compass server does all of this; its tests are `appkit/ink/e2e/try.test.ts`.
