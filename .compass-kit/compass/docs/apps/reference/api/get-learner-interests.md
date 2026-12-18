---
kind: reference
reader: developer
description: A learner's interests, strongest first.
covers: schema/openapi.yaml
---

<!-- docgen writes this page from schema/openapi.yaml: change the schema and run `make generate`, never this page. -->

# Get a learner's interests

`GET /api/v1/interests/learners/{learnerId}`

**Key:** an app key with the `read` scope.

## Parameters

| Parameter | In | Required | Type | Meaning |
| --- | --- | --- | --- | --- |
| `learnerId` | path | yes | string (uuid) | The learner's Compass id. |
| `limit` | query | no | integer, 1 to 200, default `50` | The most interests to return. |

## Example

```sh
curl "$COMPASS_URL/api/v1/interests/learners/2917ac4a-d948-4e2d-acc2-9d3b2c6863cc?limit=3" \
  -H "Authorization: Bearer $COMPASS_APP_KEY"
```

Compass answers `200`:

```json
{
  "learnerId": "2917ac4a-d948-4e2d-acc2-9d3b2c6863cc",
  "scoringVersion": "v1",
  "interests": [
    {
      "topicId": "deep-sea",
      "label": "Deep-sea creatures",
      "score": 0.6,
      "confidence": 0.293,
      "status": "declared",
      "trend": "new",
      "firstSeen": "2026-12-14T16:05:12Z",
      "lastSeen": "2026-12-14T16:05:12Z"
    },
    {
      "topicId": "volcanoes",
      "label": "Volcanoes",
      "score": 0.3,
      "confidence": 0.293,
      "status": "inferred",
      "trend": "new",
      "firstSeen": "2026-12-14T16:05:12Z",
      "lastSeen": "2026-12-14T16:05:12Z"
    },
    {
      "topicId": "sharks",
      "label": "Sharks",
      "score": 0.15,
      "confidence": 0.293,
      "status": "inferred",
      "trend": "new",
      "firstSeen": "2026-12-14T16:05:12Z",
      "lastSeen": "2026-12-14T16:05:12Z"
    }
  ]
}
```

## Answer `200`

The learner's interests.

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `learnerId` | string (uuid) | yes | The learner's Compass id. |
| `scoringVersion` | string | yes | The version of the scoring rules that made the scores. |
| `interests` | list of objects | yes | Strongest first. |
| `interests[].topicId` | string | yes | The topic's id in the topic map. |
| `interests[].label` | string | yes | The topic's name. |
| `interests[].score` | number | yes | -1 to 1. |
| `interests[].confidence` | number | yes | 0 to 1, how much recent evidence there is (not which way it points). |
| `interests[].status` | `declared` or `inferred` or `rejected` or `removed` | yes | declared (the learner named it), inferred (from behaviour), rejected (the learner said no more), removed (an adult took it off). |
| `interests[].trend` | `new` or `rising` or `steady` or `fading` | yes | `new`, `rising`, `steady` or `fading`, from recent evidence. |
| `interests[].firstSeen` | string (date-time) | no | When the first evidence on it was recorded. |
| `interests[].lastSeen` | string (date-time) | no | When the newest evidence on it was recorded. |
| `interests[].words` | list of strings | no | The student's own words for this interest (or an app's short summary of what they said; Compass cannot always tell which), newest first, at most three. Only in the answer for the student's guardians, guides and admins; the apps' interests API leaves it out. |

## Errors

A call that fails answers with a problem: JSON with `title`, `status` and `detail`. What each status means is on [the app API](../api.md#errors) page.
