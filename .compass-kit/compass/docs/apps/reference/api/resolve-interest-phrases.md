---
kind: reference
reader: developer
description: Match phrases to topic ids, with confidence.
covers: schema/openapi.yaml
---

<!-- docgen writes this page from schema/openapi.yaml: change the schema and run `make generate`, never this page. -->

# Match phrases to topics

`POST /api/v1/interests/resolve`

Answers by position and never echoes a phrase. A learner's phrase that matches nothing is kept with the learner as their own words.

**Key:** an app key with the `read` scope.

## Request body

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `phrases` | list of string, up to 200 characters, 1 to 100 | yes | The phrases to resolve. |
| `learnerId` | string (uuid) | no | The learner whose words these are, so an alias added to the topic map later resolves their evidence; also limits matches to topics suitable for their grade. |
| `phraseBy` | `learner` or `model`, default `learner` | no | `model` when a model wrote the phrases rather than the learner. |

## Example

```sh
curl -X POST "$COMPASS_URL/api/v1/interests/resolve" \
  -H "Authorization: Bearer $COMPASS_APP_KEY" \
  -H "Content-Type: application/json" \
  -d '{
  "phrases": ["volcanoes", "space rockets"],
  "learnerId": "2917ac4a-d948-4e2d-acc2-9d3b2c6863cc"
}'
```

Compass answers `200`:

```json
{
  "results": [
    {
      "topicId": "volcanoes",
      "label": "Volcanoes",
      "confidence": 1,
      "method": "exact"
    },
    {
      "topicId": "rockets",
      "label": "Rockets",
      "confidence": 0.9,
      "method": "exact"
    }
  ]
}
```

## Answer `200`

One result per phrase.

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `results` | list of objects | yes | One per phrase, in the order sent. |
| `results[].topicId` | string | no | The topic the phrase matched; absent when none did. |
| `results[].label` | string | no | The topic's name. |
| `results[].confidence` | number | yes | How sure the match is, 0 to 1. |
| `results[].method` | `exact` or `model` or `none` | yes | How it matched: `exact`, `model`, or `none`. |

## Errors

A call that fails answers with a problem: JSON with `title`, `status` and `detail`. What each status means is on [the app API](../api.md#errors) page.
