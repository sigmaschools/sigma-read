---
kind: reference
reader: developer
description: An adult removes or restores a topic, or the learner says "not anymore".
covers: schema/openapi.yaml
---

<!-- docgen writes this page from schema/openapi.yaml: change the schema and run `make generate`, never this page. -->

# Remove, restore or turn down a topic

`POST /api/v1/interests/learners/{learnerId}/controls`

Recorded with who did it. Needs the `controls` scope.

**Key:** an app key with the `controls` scope.

## Parameters

| Parameter | In | Required | Type | Meaning |
| --- | --- | --- | --- | --- |
| `learnerId` | path | yes | string (uuid) | The learner's Compass id. |

## Request body

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `topicId` | string, matching `^[a-z0-9][a-z0-9-]{0,79}$` | yes | A stable topic id. Ids never change meaning; a merged topic's id redirects. |
| `action` | `remove` or `restore` or `not_anymore` | yes | remove and restore are an adult's; not_anymore is the learner's own. |
| `actor` | object | yes | Who did it. |
| `actor.role` | `guide` or `guardian` or `admin` or `learner` | yes | `guide`, `guardian` or `admin` for `remove` and `restore`; `learner` for `not_anymore`. |
| `actor.id` | string, up to 100 characters | no | The app's own id for the person (never a name). |

## Example

```sh
curl -X POST "$COMPASS_URL/api/v1/interests/learners/2917ac4a-d948-4e2d-acc2-9d3b2c6863cc/controls" \
  -H "Authorization: Bearer $COMPASS_APP_KEY" \
  -H "Content-Type: application/json" \
  -d '{
  "topicId": "sharks",
  "action": "not_anymore",
  "actor": {
    "role": "learner"
  }
}'
```

Compass answers `200`:

```json
{
  "topicId": "sharks",
  "label": "Sharks",
  "score": 0,
  "confidence": 0.5,
  "status": "rejected",
  "trend": "steady",
  "firstSeen": "2026-12-14T16:05:12Z",
  "lastSeen": "2026-12-14T16:20:40Z"
}
```

## Answer `200`

The topic's standing after the control.

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `topicId` | string | yes | The topic's id in the topic map. |
| `label` | string | yes | The topic's name. |
| `score` | number | yes | -1 to 1. |
| `confidence` | number | yes | 0 to 1, how much recent evidence there is (not which way it points). |
| `status` | `declared` or `inferred` or `rejected` or `removed` | yes | declared (the learner named it), inferred (from behaviour), rejected (the learner said no more), removed (an adult took it off). |
| `trend` | `new` or `rising` or `steady` or `fading` | yes | `new`, `rising`, `steady` or `fading`, from recent evidence. |
| `firstSeen` | string (date-time) | no | When the first evidence on it was recorded. |
| `lastSeen` | string (date-time) | no | When the newest evidence on it was recorded. |
| `words` | list of strings | no | The student's own words for this interest (or an app's short summary of what they said; Compass cannot always tell which), newest first, at most three. Only in the answer for the student's guardians, guides and admins; the apps' interests API leaves it out. |

## Errors

A call that fails answers with a problem: JSON with `title`, `status` and `detail`. What each status means is on [the app API](../api.md#errors) page.
