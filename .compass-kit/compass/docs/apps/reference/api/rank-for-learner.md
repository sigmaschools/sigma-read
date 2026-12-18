---
kind: reference
reader: developer
description: Rank candidate items, each tagged with topic ids, for a learner.
covers: schema/openapi.yaml
---

<!-- docgen writes this page from schema/openapi.yaml: change the schema and run `make generate`, never this page. -->

# Rank items for a learner

`POST /api/v1/interests/learners/{learnerId}/rank`

**Key:** an app key with the `read` scope.

## Parameters

| Parameter | In | Required | Type | Meaning |
| --- | --- | --- | --- | --- |
| `learnerId` | path | yes | string (uuid) | The learner's Compass id. |

## Request body

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `items` | list of objects, 1 to 1000 | yes | The items to rank. |
| `items[].id` | string, 1 to 200 characters | yes | The app's own id for the item. |
| `items[].topicIds` | list of string, up to 80 characters, up to 20 | yes | The topics the item is about, most specific that fits. |
| `exploreEvery` | integer, 2 to 50 | no | Keep every nth slot for an item the learner has no view on. Omit for none. |
| `seed` | integer | no | Makes exploration's choice repeatable (for example the learner and the day). |

## Example

```sh
curl -X POST "$COMPASS_URL/api/v1/interests/learners/2917ac4a-d948-4e2d-acc2-9d3b2c6863cc/rank" \
  -H "Authorization: Bearer $COMPASS_APP_KEY" \
  -H "Content-Type: application/json" \
  -d '{
  "items": [
    {
      "id": "article-901",
      "topicIds": ["volcanoes"]
    },
    {
      "id": "article-902",
      "topicIds": ["football"]
    },
    {
      "id": "article-903",
      "topicIds": ["sharks", "oceans"]
    }
  ]
}'
```

Compass answers `200`:

```json
{
  "scoringVersion": "v1",
  "items": [
    {
      "id": "article-901",
      "score": 0.3,
      "excluded": false,
      "reason": {
        "code": "match",
        "topicId": "volcanoes",
        "text": "the learner is into volcanoes"
      }
    },
    {
      "id": "article-903",
      "score": 0.15,
      "excluded": false,
      "reason": {
        "code": "match",
        "topicId": "sharks",
        "text": "the learner is into sharks"
      }
    },
    {
      "id": "article-902",
      "score": 0,
      "excluded": false,
      "reason": {
        "code": "none",
        "text": "no view either way"
      }
    }
  ]
}
```

## Answer `200`

The items in order, excluded items last.

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `scoringVersion` | string | yes | The version of the scoring rules that made the scores. |
| `items` | list of objects | yes | Best first; excluded items last. |
| `items[].id` | string | yes | The app's own id for the item. |
| `items[].score` | number | yes | How well it fits the learner. |
| `items[].excluded` | boolean | yes | True when a topic the learner rejected or an adult removed rules the item out; such items are listed last and must not be shown. |
| `items[].reason` | object | yes | Why it is where it is. |
| `items[].reason.code` | `match` or `near` or `explore` or `none` or `avoid` or `excluded` | yes | `match` (one of its topics is an interest), `near` (close to one), `explore` (a slot kept for something new), `none` (no view either way), `avoid` (a topic the learner dislikes) or `excluded` (rejected or removed). |
| `items[].reason.topicId` | string | no | The topic the reason is about. |
| `items[].reason.via` | string | no | The learner's interest the score spread from. |
| `items[].reason.text` | string | yes | A short reason in words, for logs and admin screens. |

## Errors

A call that fails answers with a problem: JSON with `title`, `status` and `detail`. What each status means is on [the app API](../api.md#errors) page.
