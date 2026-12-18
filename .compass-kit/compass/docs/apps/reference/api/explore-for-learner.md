---
kind: reference
reader: developer
description: Topics near a learner's strongest interests that they have no view on yet.
covers: schema/openapi.yaml
---

<!-- docgen writes this page from schema/openapi.yaml: change the schema and run `make generate`, never this page. -->

# Suggest new topics

`GET /api/v1/interests/learners/{learnerId}/explore`

**Key:** an app key with the `read` scope.

## Parameters

| Parameter | In | Required | Type | Meaning |
| --- | --- | --- | --- | --- |
| `learnerId` | path | yes | string (uuid) | The learner's Compass id. |
| `limit` | query | no | integer, 1 to 50, default `5` | The most topics to return. |

## Example

```sh
curl "$COMPASS_URL/api/v1/interests/learners/2917ac4a-d948-4e2d-acc2-9d3b2c6863cc/explore?limit=3" \
  -H "Authorization: Bearer $COMPASS_APP_KEY"
```

Compass answers `200`:

```json
{
  "scoringVersion": "v1",
  "topics": [
    {
      "topicId": "anglerfish",
      "label": "Anglerfish",
      "score": 0.48,
      "near": ["deep-sea"]
    },
    {
      "topicId": "jellyfish",
      "label": "Jellyfish",
      "score": 0.48,
      "near": ["deep-sea"]
    },
    {
      "topicId": "coral-reefs",
      "label": "Coral reefs",
      "score": 0.375,
      "near": ["deep-sea", "sharks"]
    }
  ]
}
```

## Answer `200`

Suggestions, best first.

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `scoringVersion` | string | yes | The version of the scoring rules that made the scores. |
| `topics` | list of objects | yes | Topics near the learner's strongest interests that they have no view on yet, best first. |
| `topics[].topicId` | string | yes | The topic's id in the topic map. |
| `topics[].label` | string | yes | The topic's name. |
| `topics[].score` | number | yes | How strongly it is suggested, from the interests it is near. |
| `topics[].near` | list of strings | yes | The learner's interests it is near. |

## Errors

A call that fails answers with a problem: JSON with `title`, `status` and `detail`. What each status means is on [the app API](../api.md#errors) page.
