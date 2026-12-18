---
kind: reference
reader: developer
description: Every function and attribute of compass-ink.js, and the ink format it saves.
covers: appkit/ink/compass-ink.js
---

# compass-ink.js

The ink kit, version 1.4. Served at `/kit/ink/1/compass-ink.js` by every Compass server, to any origin. How to use it: [the ink guide](../guides/ink.md). The rules: [app contract](../../../APP-CONTRACT.md) section 18.

## `CompassInk`

| Member | What it is |
| --- | --- |
| `version` | The kit's version, such as `"1.4.0"`. |
| `format` | The ink format's version, `1`. |
| `layer(options)` | Lays the ink layer over the page and returns it (below). |
| `problems(doc)` | The problems with an ink document, as sentences; `[]` when it is valid. |
| `inches(grade)` | Top line to bottom line of printed writing paper for a grade, in inches. |
| `pxPerInch(env)` | Page pixels per real inch for a kind of device. |
| `lineHeight(grade)` | `inches(grade)` in page pixels on this device. |
| `characterReader({ note } or { server })` | The device reader for an app that finds its own characters, such as one reading worked arithmetic (since 1.4). Resolves to `{ read(strokes, kind), sure }`, or `null` when its weights could not be loaded from that Compass server. `read` answers at once and sends nothing: `{ text, alternatives, sure, chance, agreed, readers, check }`. Since 1.4.8 the page has two readers: a digit or × is read by a picture reader and checked by the stroke reader, and `sure` holds only when the stroke reader's top reading is the same (`agreed`; 1.4.9 alone also asked that the stroke reader not take the ink for a letter); `check` is the stroke reader's own `{ text, sure, chance }`. `readers` says which ran (empty for an empty read): `both`, `strokes` (the stroke reader alone: a letter, or the picture reader not loaded) or `picture` (the picture reader alone). `chance` is the reading reader's own share among the kind's characters, not a chance that the reading is right. `check` is there only when both readers read the character. A letter is read by the stroke reader alone, sure on its own. When one reader could not be loaded the other reads alone, never `agreed`, and the picture reader alone is never `sure`. `strokes` are the kit's strokes (`{ points }`) or plain lists of `[x, y]`; `kind` is `digit`, `letter` or `math` (a digit or ×). It is the reader `read()` uses for a digit or letter, sure at the same thresholds, and like it has been sure and wrong on a child's writing, so an app asks the student, or Compass, when it matters. |

## `layer(options)`

| Option | Default | |
| --- | --- | --- |
| `learner` | none | The student's id from the profile. Without it no ink is kept. |
| `question` | none | Your id for the question on screen. Without it no ink is kept. |
| `over` | `document.body` | The element a pen can write on. |
| `app` | the page's host and path | Keeps your ink apart from other apps' in the page's storage. |
| `keep` | `true` | `false` keeps no ink in the page's storage. |
| `tools` | `true` | `false` hides the kit's pen, eraser and undo buttons. |
| `width` | `2.4` | Line width in page pixels at middling pressure. |
| `color` | dark blue-grey | The student's ink colour, for a page whose background would hide the default, such as a dark page (since 1.4.16). |

## The layer

| Function | |
| --- | --- |
| `area(element, { name, ruling, grade, lineHeight, boxes })` | Marks a writing area and returns `{ name, strokes(), clear(), remove() }`. `ruling`: `"blank"`, `"lines"` or `"boxes"`. The name cannot be `page` or start with `#`. |
| `question(id)` | Moves to another question; with no argument, returns the current one. |
| `data(anchor?)` | The ink document, erased strokes included; `anchor` limits it to one area or problem. |
| `strokes(anchor?)` | The strokes showing now. |
| `read(anchor?, { note, kind, context })` | Asks Compass what the student wrote there (since 1.1, contract section 18.1). Resolves, never rejects, to `{ status, text, alternatives, by, reason? }` (`by`: `both` when the page's own reader and Compass read a digit or letter, `device` when only the page's reader did, else `compass`): `status` is `"sure"`, `"unsure"` or `"unavailable"`. `kind`: `digit`, `letter`, `word`, `number`, `working`, `text` or `sketch`. `note` is the student's note (`compass.profileToken`). For a digit or letter the page's reader and Compass read at once: Compass's sure reading is the answer even when the page's reader read otherwise (since 1.4.6; `by: "both"` when the page's reader was sure of the same, else `compass`), and when Compass is unsure or gives no answer a sure page reading is offered as `unsure` (`by: "device"` when Compass gave no answer). `device: "alone"` (since 1.2) answers from the page's reader alone, sending nothing, only when it is sure; when it is unsure, or its weights could not be loaded, Compass is asked as for `device: false`. `device: false` asks Compass alone. Once its weights are loaded in the page, the page's reader can answer without Compass, with `device: "alone"` when it is sure (a note is still needed), or with `characterReader` (above), which never asks Compass. `reason`, when unavailable: `timeout`, `limit`, `error`, `busy`, `budget`, `off` (from Compass), `note` (no note, or one Compass refused) or `offline`. `seconds` (since 1.3.1), when Compass read it: how long its reading model took; the rest of the wait is the network and Compass. A `working` reading is sure only when both of Compass's reads have the same lines, and a `digit` reading only offers digits (both since 1.3.1). `answer` (since 1.3.2), for `working` when Compass reads the final answer on its own: the answer as written, digits only (empty when none was found), and `status` is then about it, with `alternatives` the other read's answer. |
| `pieces()` | The student's ink showing now, grouped and tied to the problem or writing area it belongs to (since 1.3): `[{ key, strokes, box }]`. Ink written on a problem is that problem's; ink written beside one (within 160 page pixels; strokes within 28 of each other count as one piece) goes to the nearest; the rest is `page`'s. `box` is on the screen. Since 1.3 `read(problem)` and `clear(problem)` take all the ink tied to the problem, measured from its corner. |
| `readAll({ note, kind, kinds, contexts, keys, device })` | Reads every piece at once (since 1.3), resolving to `{ key: reading }` for each key with ink. `kind` defaults to `working`; `kinds` and `contexts` give one per key; a problem's context is otherwise its `data-compass-context`. `keys` limits it to those keys. |
| `mark(target, { type, label })` | Points at something on the page in the app's colour, purple (since 1.3). `target`: an element, `{ problem, text, nth }` (the `nth` place `text` is found in the problem, or the whole problem), or `{ ink: key }` (the student's ink tied to `key`). `type`: `circle` (the default), `underline`, `highlight`, `box`, `tick` or `arrow`. A label sits above the mark, or beside a tick or an arrow. The mark is found again at every redraw, so it follows its target through scrolling, reflowing, resizing and turning. Not kept, and never erased by the student. Returns `{ id, box(), rects(), remove() }`: `box()` is the target's place on the screen now. |
| `marks()`, `clearMarks()` | The marks showing, as `{ id, type, label }`; and removing them all. |
| `add(strokesOrDocument)` | Puts strokes on the layer (saved ink, or strokes your app draws with `author: "app"`, `input: "code"`). Returns the problems found; adds nothing if there are any. |
| `undo()` | Takes back the student's last stroke, erasing or clearing (never strokes put there by `add`). Returns whether there was one. |
| `clear(anchor?)` | Erases the student's ink, all of it or one area's or problem's. |
| `clearApp()` | Erases what your app drew, marks included. |
| `tool("pen" \| "eraser")` | Sets the tool; with no argument, returns it. |
| `fingerWrites(on)` | Turns finger and mouse writing on or off everywhere; with no argument, returns it. |
| `on("change" \| "stroke", fn)` | `change` gets `{ reason, count }` after every change (`reason`: `stroke`, `erase`, `undo`, `clear`, `clear-app`, `add`, `palm`, `question` or `tool`); `stroke` gets each finished stroke. Returns a function that stops listening. |
| `stats()` | `{ palms, strokes }`: touches set aside as a resting hand, and strokes showing. |
| `redraw()` | Draws again (the kit does this itself on scroll, resize and page changes). |
| `destroy()` | Removes the layer and its buttons, keeping the ink in storage. |

## Attributes the kit reads

| Attribute | |
| --- | --- |
| `data-compass-problem="name"` | A problem or passage; ink on it is pinned to it. |
| `data-compass-area="name"` | A writing area (set by `area()`). |
| `data-compass-ink-anchor="name"` | Any other element ink should be pinned to. A scrolling box with an `id` and no name is pinned as `#id`. |
| `data-compass-context="38 × 4"` | The problem as `readAll` sends it for `working` (since 1.3). Never the answer. |
| `data-compass-ink-ignore` | An element a pen uses rather than writes on. Controls (by tag, `role`, tab stop, `onclick` or pointer cursor) are found without it. Inside a writing area (since 1.4.1) a control or a marked element is pressed too; the area itself is not. |
| `data-compass-ink-cover` | A card shown over the writing, such as a worked example or a dialog: while it shows, the ink under it is not drawn and a pen on it presses rather than writes (since 1.4.4). |

## The ink format

`ink.data()` returns a document in the format of [`schema/json/ink.schema.json`](../../../schema/json/ink.schema.json):

```json
{
  "v": 1, "fields": ["x", "y", "t", "p"], "question": "multiply-2",
  "frame": { "dpr": 2, "pxPerInch": 132, "kit": "1.3.3" },
  "strokes": [
    { "id": "6f1d…", "kind": "ink", "author": "student", "input": "pen", "t0": 1795029990000,
      "anchor": { "key": "multiply-2", "w": 760, "h": 120 },
      "points": [[200, 40, 0, 0.42], [206, 52, 16, 0.55]] }
  ]
}
```

- A point is `[x, y, t, p]`: page pixels from the anchor's top-left corner, milliseconds since the stroke began, and pen pressure from 0 to 1, or `null` for a finger or a mouse.
- Erasing, clearing and undoing never delete a stroke: they set its `erased` time. `strokes()` gives only what is showing; `data()` gives everything.
- `author` is a role (`student`, `app`, `guide`), never a name.
