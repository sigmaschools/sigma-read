---
kind: reference
reader: developer
description: A short interest summary to put in a model prompt.
covers: schema/openapi.yaml
---

<!-- docgen writes this page from schema/openapi.yaml: change the schema and run `make generate`, never this page. -->

# Get interest context for a prompt

`GET /api/v1/interests/learners/{learnerId}/context`

Built from approved topic labels only, never a learner's words or name. It invites a model to mention an interest when one fits; it never instructs it to.

**Key:** an app key with the `read` scope.

## Parameters

| Parameter | In | Required | Type | Meaning |
| --- | --- | --- | --- | --- |
| `learnerId` | path | yes | string (uuid) | The learner's Compass id. |
| `maxChars` | query | no | integer, 150 to 2000, default `600` | The longest the summary may be, in characters. |

## Example

```sh
curl "$COMPASS_URL/api/v1/interests/learners/2917ac4a-d948-4e2d-acc2-9d3b2c6863cc/context?maxChars=300" \
  -H "Authorization: Bearer $COMPASS_APP_KEY"
```

Compass answers `200`:

```json
{
  "scoringVersion": "v1",
  "text": "Things this learner has shown interest in: deep-sea creatures (said so, strong), volcanoes (new), sharks (new). Mention one only when it fits what you are already talking about; do not bring them up for their own sake or in every reply.",
  "interests": 3
}
```

## Answer `200`

The summary; empty when the learner has no interests yet.

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `scoringVersion` | string | yes | The version of the scoring rules that made the scores. |
| `text` | string | yes | Context for a model prompt, not an instruction. Empty when there is nothing to say. |
| `interests` | integer | yes | How many topics the text names. |

## Errors

A call that fails answers with a problem: JSON with `title`, `status` and `detail`. What each status means is on [the app API](../api.md#errors) page.
