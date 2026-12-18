---
kind: reference
reader: developer
description: The evidence behind a learner's score on one topic.
covers: schema/openapi.yaml
---

<!-- docgen writes this page from schema/openapi.yaml: change the schema and run `make generate`, never this page. -->

# Explain an interest score

`GET /api/v1/interests/learners/{learnerId}/topics/{topicId}/explain`

**Key:** an app key with the `read` scope.

## Parameters

| Parameter | In | Required | Type | Meaning |
| --- | --- | --- | --- | --- |
| `learnerId` | path | yes | string (uuid) | The learner's Compass id. |
| `topicId` | path | yes | string, matching `^[a-z0-9][a-z0-9-]{0,79}$` | A topic's id in the topic map. |

## Example

```sh
curl "$COMPASS_URL/api/v1/interests/learners/2917ac4a-d948-4e2d-acc2-9d3b2c6863cc/topics/volcanoes/explain" \
  -H "Authorization: Bearer $COMPASS_APP_KEY"
```

Compass answers `200`:

```json
{
  "scoringVersion": "v1",
  "interest": {
    "topicId": "volcanoes",
    "label": "Volcanoes",
    "score": 0.3,
    "confidence": 0.293,
    "status": "inferred",
    "trend": "new",
    "firstSeen": "2026-12-14T16:05:12Z",
    "lastSeen": "2026-12-14T16:05:12Z"
  },
  "events": [
    {
      "type": "liked",
      "app": "sigma-read",
      "occurredAt": "2026-12-14T16:05:12Z",
      "weight": 0.3,
      "weightNow": 0.3,
      "fromPhrase": false
    }
  ]
}
```

## Answer `200`

The score and its evidence, newest first.

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `scoringVersion` | string | yes | The version of the scoring rules that made the score. |
| `interest` | object | yes | One of the learner's interests. |
| `interest.topicId` | string | yes | The topic's id in the topic map. |
| `interest.label` | string | yes | The topic's name. |
| `interest.score` | number | yes | -1 to 1. |
| `interest.confidence` | number | yes | 0 to 1, how much recent evidence there is (not which way it points). |
| `interest.status` | `declared` or `inferred` or `rejected` or `removed` | yes | declared (the learner named it), inferred (from behaviour), rejected (the learner said no more), removed (an adult took it off). |
| `interest.trend` | `new` or `rising` or `steady` or `fading` | yes | `new`, `rising`, `steady` or `fading`, from recent evidence. |
| `interest.firstSeen` | string (date-time) | no | When the first evidence on it was recorded. |
| `interest.lastSeen` | string (date-time) | no | When the newest evidence on it was recorded. |
| `interest.words` | list of strings | no | The student's own words for this interest (or an app's short summary of what they said; Compass cannot always tell which), newest first, at most three. Only in the answer for the student's guardians, guides and admins; the apps' interests API leaves it out. |
| `events` | list of objects | yes | The events behind the score, newest first. |
| `events[].type` | string | yes | The evidence type. |
| `events[].app` | string | yes | The app that recorded it. |
| `events[].occurredAt` | string (date-time) | yes | When it happened. |
| `events[].weight` | number | yes | The weight it was recorded with. |
| `events[].weightNow` | number | yes | The weight after fading. |
| `events[].fromPhrase` | boolean | yes | True when it came from the learner's words rather than a topic id. |
| `events[].actor` | object | no | Who recorded a control (a remove, restore or not anymore). |
| `events[].actor.role` | string | yes | Their role. |
| `events[].actor.id` | string | no | The app's own id for the person. |
| `events[].actor.app` | string | no | The app that sent the control. |

## Errors

A call that fails answers with a problem: JSON with `title`, `status` and `detail`. What each status means is on [the app API](../api.md#errors) page.
