---
kind: explanation
reader: developer
description: Three small experiments, and which part of the contract each one shows working.
---

# Three experiments that show the contract

Three experiments show the contract working. They are trial apps, not models of how an app should be built or teach: take from them how reports, records and tests work, and nothing more. Each is a plain web page with no server, no accounts and no storage of its own, built with `compass app init` and tested with `node --test`. Read them in this order: each adds something to the one before.

| App | What a student does | What it shows you |
| --- | --- | --- |
| [Spell](https://github.com/sigmaschools/spell) | Hears a word, types it | The smallest whole app: one part, a record, a due date |
| [Reading Test Prep](https://github.com/sigmaschools/reading-test-prep) | Answers reading questions on a passage | Using the student's profile, items tagged with skills |
| Handwriting | Writes letters with a pen | Its own writing pad and scorer, and `mastery` reports |

## Spell: one part, a record, a due date

Spell is the smallest. The logic is in `spell.js`, with no page code, so `test/spell.test.js` walks a learner through months of sets in milliseconds. The page is `index.html`.

- **It asks only when owed.** `compass.parts` names the parts Compass wants today; Spell has one, `set`. When it is not owed, or nothing is due, Spell says when its next words come and reports nothing.
- **One part report per set.** `finish()` calls `compass.finishPart` with every first attempt as an item, so Compass's score bands turn the set into XP. It sends no XP of its own, which an app may do ([XP and the work log](guides/xp.md)).
- **A record and a due date.** It saves the learner's words with `compass.saveState(record, { set: nextDue })`. Compass keeps the record, hands it back as `compass.state` next time, and skips Spell on a day with nothing due. The whole record stays under 4 KB.
- **A placement set.** A new learner's first set finds a starting point, reported as a normal part with its own title.

## Reading Test Prep: the profile and skills

Reading Test Prep keeps Spell's shape (one part, `session`; a record; `test/prep.test.js` on logic kept apart in `prep.js`) and adds two things.

- **It starts from what Compass knows.** `compass.profile` carries the student's grade, levels and test scores ([the student profile](reference/profile.md)). `Prep.plan` starts at the student's reading level, or a typical level for their grade when no app has reported one, then moves toward about 80 to 85% right first time using its own record.
- **Each item names a skill.** Items carry a `skill` id, so Compass can say which skills a student practised and missed, not only a score. How to choose skill ids: [Skills from the knowledge graph](guides/skills.md).
- **Its own content checks.** Its questions are data in `bank/`, and a validator in `tools/lib/` (tested by `test/validate.test.js`) refuses a passage that breaks the bank's rules, so a writer can add questions without reading the app's code.

## Handwriting: a richer app

Its repository is private for now; the patterns are what matter here.

- **Several parts in a visit.** Each letter of the day is its own part, reported as it finishes, so a student who stops halfway keeps credit for the letters done.
- **A `mastery` report.** Beyond correct and wrong, it says which letters are mastered, written into the page as a report block after each save. A letter counts as mastered only when it is written well on blank lines on a later day, with a pen.
- **The profile's grade** sizes the ruled lines to the grade's writing paper.
- **Tests on real strokes.** Its scorer is tested with recorded stroke files in `test/strokes/`, so a change to how letters are judged comes with the writing that shows it.

It draws its own pad. A new app that takes writing should start from the [ink kit](guides/ink.md) instead, which handles the pen, palms and storage.

## What all three do

- Open on a Start screen, so the browser lets them speak or play sound.
- Report work, not XP; the registry entry's `xp` and score bands turn it into XP. A first-party app may report its own XP instead, and Compass takes it as reported ([XP and the work log](guides/xp.md)).
- End on a screen matched by `doneWhen` (`#finished`), so Compass knows the app is done.
- Keep every decision in a script that never touches the page, and test that script directly ([Testing your app](guides/testing.md)).
- Carry the Compass design in `ui/` or their own stylesheet using its colour tokens ([Design](../design/README.md)).
