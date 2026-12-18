---
kind: reference
reader: developer
description: Report a unit of work a learner finished in the app outside Compass.
covers: schema/openapi.yaml
---

<!-- docgen writes this page from schema/openapi.yaml: change the schema and run `make generate`, never this page. -->

# Report work done outside Compass

`POST /api/v1/apps/learners/{learnerId}/outside-work`

For a first-party app whose student finished work with Compass closed or on a device without Compass (app contract section 16). Compass recorded none of it, so it counts on the app's word alone: XP by the app's registry rule, on the learner's day the unit finished, and every screen that shows it says it was done outside Compass. The report is the one the app would have put in its page; today only `comprehension` reports, with `finishedAt` within the last 7 days. The same `unitId` again changes nothing. A unit Compass also saw finish in a recorded session counts once. Needs the `write` scope, and the learner must have the app in their plan.

**Key:** an app key with the `write` scope.

## Parameters

| Parameter | In | Required | Type | Meaning |
| --- | --- | --- | --- | --- |
| `learnerId` | path | yes | string (uuid) | The learner's Compass id. |

## Request body

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `unitId` | string, 1 to 200 characters | yes | The app's own id for the unit (its reading session), unique for the learner in the app. |
| `timeZone` | string, up to 64 characters | no | The IANA zone of the device the work was done on, for the day it counts on. Absent, the zone of the learner's newest Compass session. |
| `report` | object | yes | A `comprehension` report (app contract 2.2): one reading discussion finished. |
| `report.kind` | `comprehension` | yes | Always `comprehension`. |
| `report.article` | string, at least 1 character | yes | The title of the text the discussion was about. |
| `report.words` | integer, 0 or more | no | The text's length in words. |
| `report.overall` | number | no | The app's score for the whole discussion. |
| `report.skills` | object | no | Each reading skill the discussion touched, by id, with the app's rating in its own words (for example `partly`). |
| `report.selfRating` | string, or null | no | How the student rated their own understanding, in the app's words; null when not asked. |
| `report.finishedAt` | string (date-time), or null | no | When the discussion ended (UTC). Required when the report is sent as work finished outside Compass. |
| `report.articleLexile` | number | no | The text's level on the Lexile scale. |
| `report.levelBefore` | number | no | The learner's level before this discussion, Lexile. |
| `report.levelAfter` | number | no | The learner's level after it; equal to `levelBefore` when it did not move. |
| `report.items` | list of objects, up to 200 | no | The discussion's questions and how the student answered each (app contract 2.5, since 1.7). Read as learning evidence only; never counted for XP, completions or the work log. |
| `report.items[].prompt` | string, up to 1000 characters | yes | The question as the learner saw it. |
| `report.items[].answer` | string, or null | no | The learner's answer, or null when they gave none. |
| `report.items[].correct` | boolean | no | Whether the answer was right, when the app marks right or wrong. |
| `report.items[].rating` | string, up to 50 characters | no | The app's own rating of the answer (for example `partly`), when it does not mark right or wrong. |
| `report.items[].ms` | number, 0 or more | no | Milliseconds from the question appearing to the answer. |
| `report.items[].id` | string, up to 100 characters | no | The question's own id, the same every time it is asked. |
| `report.items[].skill` | string, up to 100 characters | no | The reading skill the question practises: a shared reading skill id, or the app's own name for it. |
| `report.xp` | number, 0 to 10000 | no | The Compass XP the discussion earned, as the app worked it out (app contract 9, since 1.48): a number from 0 to 10,000 (outside that it is not a figure, so a broken app cannot break a student's screens). Read from a first-party app only, and taken exactly as reported; absent, the registry's `xp` rule gives the article its XP. |
| `report.appVersion` | string, up to 64 characters | no | The app's own version or build. |

## Example

```sh
curl -X POST "$COMPASS_URL/api/v1/apps/learners/2917ac4a-d948-4e2d-acc2-9d3b2c6863cc/outside-work" \
  -H "Authorization: Bearer $COMPASS_APP_KEY" \
  -H "Content-Type: application/json" \
  -d '{
  "unitId": "reading-session-4417",
  "timeZone": "America/Chicago",
  "report": {
    "kind": "comprehension",
    "article": "How bees make honey",
    "words": 640,
    "overall": 78,
    "articleLexile": 720,
    "finishedAt": "2026-12-14T21:30:00Z"
  }
}'
```

Compass answers `200`:

```json
{
  "added": true,
  "day": "2026-12-14"
}
```

## Answer `200`

Whether this call added the unit, and the day it counts on.

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `added` | boolean | yes | False when the unit was already reported. |
| `day` | string (date) | yes | The learner's local day the unit counts on. |

## Errors

A call that fails answers with a problem: JSON with `title`, `status` and `detail`. What each status means is on [the app API](../api.md#errors) page.
