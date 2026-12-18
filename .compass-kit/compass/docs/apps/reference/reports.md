---
kind: reference
reader: developer
description: Every field of the part, state, level, mastery and comprehension reports.
covers: schema/openapi.yaml
---

# Reports

Every field of every report an app can write. An app puts a report in its page as a JSON block, and Compass reads it:

```html
<script type="application/json" data-compass-report>
  { "kind": "part", "part": "addition", "status": "finished", "correct": 3, "wrong": 0 }
</script>
```

Compass keeps each distinct report once and checks it against its kind's schema. A report with a problem is still used as far as it can be read, and the problem is listed on the session; `compass app dev` and `compass app check` show the same problem at once. Fields a schema does not list are kept and ignored. The helper's `finishPart`, `saveState` and `reportLevel` write the first three kinds for you ([compass-app.js](helper.md)).

The tables below are generated from `schema/openapi.yaml`, so they always match what Compass checks.

<!-- generated: reports -->

## `part`

A `part` report (app contract 2.2): one part of the app's work, finished. The one report kind for a finished unit of work, whatever the app calls it (an operation, a set of words, a level). Fields not listed here are kept and ignored.

Schema: `schema/json/app-report-part.schema.json`.

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `kind` | `part` | yes | Always `part`. |
| `part` | string, 1 to 100 characters | yes | The part's name, as in `compass_parts` when the visit named its parts. |
| `status` | `finished` | yes | Always `finished`: a part is reported only when it is fully finished, never when stopped early. |
| `correct` | integer, 0 or more | no | Questions answered right. |
| `wrong` | integer, 0 or more | no | Questions answered wrong. |
| `seconds` | number, 0 or more | no | Time spent on the part. |
| `title` | string, up to 200 characters | no | How the part is named to a student, guide or guardian (for example "Words ending in -tion"); the work log uses it when present. |
| `items` | list of objects, up to 500 | no | Each question as the learner met it, in order. |
| `items[].prompt` | string, up to 500 characters | yes | The question as the learner saw it. |
| `items[].answer` | any, or null | no | The learner's answer as they gave it (a string or a number), or null when they gave none. |
| `items[].correct` | boolean | yes | Whether the answer was right. |
| `items[].ms` | number, 0 or more | no | Milliseconds from the question appearing to the answer. |
| `items[].id` | string, up to 100 characters | no | The question's own id, the same for every student and every time it is asked (app contract 2.5, since 1.7). |
| `items[].skill` | string, up to 100 characters | no | The app's own stable name for what the question practises (app contract 2.5, since 1.7). |
| `items[].voice` | boolean | no | True when the question was answered aloud. Since 1.5, and required on every spoken answer since 1.12 (app contract 15). |
| `items[].heard` | string | no | The words heard, when they differ from `answer`. Since 1.5, and required then on a spoken answer since 1.12 (app contract 15). |
| `xp` | number, 0 to 10000 | no | The Compass XP the part earned, as the app worked it out (app contract 9, since 1.48): a number from 0 to 10,000 (outside that it is not a figure, so a broken app cannot break a student's screens). Read from a first-party app only, and taken exactly as reported; absent, the registry's `xp` rule gives the part its XP. |
| `appVersion` | string, up to 64 characters | no | The app's own version or build, so a result can be traced to the build that produced it. |

## `state`

A `state` report (app contract 2.2): the app's own record for this learner, kept by Compass and handed back as `compass_state`.

Schema: `schema/json/app-report-state.schema.json`.

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `kind` | `state` | yes | Always `state`. |
| `data` | string, up to 8000 characters | yes | Opaque to Compass, at most 8,000 characters. Compass escapes it when it adds it to the launch address. |
| `due` | map of strings (date) | no | Part name to the local date (YYYY-MM-DD) it is next needed. |
| `appVersion` | string, up to 64 characters | no | The app's own version or build. |

## `level`

A `level` report (app contract 2.2): the learner's level in a subject, with its history.

Schema: `schema/json/app-report-level.schema.json`.

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `kind` | `level` | yes | Always `level`. |
| `subject` | string | no | The subject (`reading`, `math`, …); the session's subject when absent. |
| `scale` | `lexile` or `course` | yes | `lexile`, or `course` for a course and the percent of it done. |
| `value` | number | yes | A Lexile measure as a whole number (negative for BR levels), or the percent of the course done. |
| `course` | string | no | The course's name, for `course`. |
| `setAt` | string (date-time) | yes | When the level last changed (UTC). |
| `history` | list of objects | no | Every earlier level, oldest first, each with `value`, `setAt` and, for `course`, `course`; empty when there is none. |
| `history[].value` | number | yes | The level then, on the report's scale. |
| `history[].setAt` | string (date-time) | yes | When that level was reached (UTC). |
| `history[].course` | string | no | The course's name, for `course`. |
| `appVersion` | string, up to 64 characters | no | The app's own version or build. |

## `mastery`

A `mastery` report (app contract 2.2, since 1.13): where the learner stands now on every item the app teaches (a math fact, a spelling pattern), in groups, for the mastery chart adults see. The whole picture each time, not a change. Fields not listed here are kept and ignored.

Schema: `schema/json/app-report-mastery.schema.json`.

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `kind` | `mastery` | yes | Always `mastery`. |
| `title` | string, 1 to 60 characters | yes | What the chart is called ("Math facts"). An app that sends more than one chart gives each its own title. |
| `subject` | string | no | The subject (`reading`, `math`, …); the session's subject when absent. |
| `groups` | list of objects, 1 to 12 | yes | The groups, in the order the chart shows them. |
| `groups[].name` | string, 1 to 60 characters | yes | The group's name as adults read it, at most 60 characters. |
| `groups[].items` | list of objects, up to 1000 | yes | Every item of the group, seen or not, in the order the chart shows them. |
| `groups[].items[].label` | string, 1 to 60 characters | yes | The item as an adult reads it ("7 × 8 = 56"). |
| `groups[].items[].skill` | string, up to 100 characters | no | The knowledge graph id of the skill the item is (since 1.40): its stage is then that skill's evidence, under the app's own rule for each stage. Left out when the item is not one skill of the map. |
| `groups[].items[].stage` | `unseen` or `learning` or `fluent` or `mastered` | yes | Where a learner stands on one item, as the app judges it: `unseen` (not met yet), `learning` (met, not yet reliable), `fluent` (right and quick now, not yet shown to last) and `mastered` (still right and quick after days away). The app decides what each takes; Compass only shows it. |
| `appVersion` | string, up to 64 characters | no | The app's own version or build. |

## `comprehension`

A `comprehension` report (app contract 2.2): one reading discussion finished.

Schema: `schema/json/app-report-comprehension.schema.json`.

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `kind` | `comprehension` | yes | Always `comprehension`. |
| `article` | string, at least 1 character | yes | The title of the text the discussion was about. |
| `words` | integer, 0 or more | no | The text's length in words. |
| `overall` | number | no | The app's score for the whole discussion. |
| `skills` | object | no | Each reading skill the discussion touched, by id, with the app's rating in its own words (for example `partly`). |
| `selfRating` | string, or null | no | How the student rated their own understanding, in the app's words; null when not asked. |
| `finishedAt` | string (date-time), or null | no | When the discussion ended (UTC). Required when the report is sent as work finished outside Compass. |
| `articleLexile` | number | no | The text's level on the Lexile scale. |
| `levelBefore` | number | no | The learner's level before this discussion, Lexile. |
| `levelAfter` | number | no | The learner's level after it; equal to `levelBefore` when it did not move. |
| `items` | list of objects, up to 200 | no | The discussion's questions and how the student answered each (app contract 2.5, since 1.7). Read as learning evidence only; never counted for XP, completions or the work log. |
| `items[].prompt` | string, up to 1000 characters | yes | The question as the learner saw it. |
| `items[].answer` | string, or null | no | The learner's answer, or null when they gave none. |
| `items[].correct` | boolean | no | Whether the answer was right, when the app marks right or wrong. |
| `items[].rating` | string, up to 50 characters | no | The app's own rating of the answer (for example `partly`), when it does not mark right or wrong. |
| `items[].ms` | number, 0 or more | no | Milliseconds from the question appearing to the answer. |
| `items[].id` | string, up to 100 characters | no | The question's own id, the same every time it is asked. |
| `items[].skill` | string, up to 100 characters | no | The reading skill the question practises: a shared reading skill id, or the app's own name for it. |
| `xp` | number, 0 to 10000 | no | The Compass XP the discussion earned, as the app worked it out (app contract 9, since 1.48): a number from 0 to 10,000 (outside that it is not a figure, so a broken app cannot break a student's screens). Read from a first-party app only, and taken exactly as reported; absent, the registry's `xp` rule gives the article its XP. |
| `appVersion` | string, up to 64 characters | no | The app's own version or build. |

<!-- end generated -->
