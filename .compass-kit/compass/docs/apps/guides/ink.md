---
kind: how-to
reader: developer
description: Let a student write and draw with a pen or finger, with ink kept for each learner and question.
covers: appkit/ink/
---

# Ink: writing and drawing on the screen

`compass-ink.js` lets a student write on your page: with a pen anywhere, and with a finger or mouse in places you mark for writing. You get the ink as data to keep and show again, and you never write pointer code, palm rejection or storage. The rules are in the [app contract](../../../APP-CONTRACT.md), section 18; to have ink read, see [Reading and marking ink](ink-reading.md).

## Add it

```html
<script src="https://YOUR-COMPASS-SERVER/kit/ink/1/compass-ink.js"></script>
<script>
  const ink = CompassInk.layer({
    learner: profile.sub,      // from compass_profile; without it no ink is kept
    question: "multiply-2",    // your id for the question on screen
  });
</script>
```

The kit lays a transparent layer over the page and draws a pen button, eraser and undo in the bottom-right corner (`tools: false` to draw your own).

## Where a student can write

| Input | Outside a writing area | Inside one |
| --- | --- | --- |
| Pen | Writes | Writes |
| Finger or mouse | Uses your page | Writes |
| Finger or mouse, pen button on | Writes | Writes |

Any input on a control (a button, link, field, `role`, tab stop or `onclick`) presses it, in a writing area too; outside one, so does anything with a pointer cursor. Mark anything else a pen should press with `data-compass-ink-ignore`, and a card shown over the writing with `data-compass-ink-cover`.

A writing area suits ruled handwriting lines or an answer box:

```js
const answer = ink.area(document.getElementById("answer"), { ruling: "lines", grade: profile.grade });
```

`ruling` is `"blank"`, `"lines"` (sized for the grade's writing paper) or `"boxes"` (with `boxes: n`).

## Tie ink to your problems

Ink is pinned to the element it is written on, so it follows that element through scrolling and resizing. Give each problem a stable name:

```html
<div data-compass-problem="multiply-2">38 × 4 = …</div>
```

Hidden problems hide their ink until shown again. A box that scrolls by itself needs a name or an `id`, or its ink stays put while the text moves. `page` and names starting with `#` are the kit's.

## Questions and learners

Ink is kept in the page's storage per app, learner and question for 30 days. Call `ink.question(id)` on moving to another question. Always pass `learner`: devices are shared, and one child must never see another's working. A browser may clear storage, so when ink matters, put `ink.data()` ([format](../reference/ink.md#the-ink-format)) in your own report or state.

## Test it

Write in `compass app dev` with a mouse inside a writing area, or with the pen button on. On an iPad, check that a finger still scrolls and a resting hand leaves no marks.

Every function: [`compass-ink.js` reference](../reference/ink.md).
