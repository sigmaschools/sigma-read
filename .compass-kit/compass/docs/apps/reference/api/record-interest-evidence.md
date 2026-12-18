---
kind: reference
reader: developer
description: Record interest evidence, up to 500 events, idempotently.
covers: schema/openapi.yaml
---

<!-- docgen writes this page from schema/openapi.yaml: change the schema and run `make generate`, never this page. -->

# Record interest evidence

`POST /api/v1/interests/evidence`

Each event names a learner, a topic id or the learner's own words, a registered evidence type the calling app owns, and a source reference. The same (learner, app, type, sourceRef) again changes nothing. Needs the `write` scope. Answers by position; never echoes a phrase.

**Key:** an app key with the `write` scope.

## Request body

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `events` | list of objects, 1 to 500 | yes | The events, up to 500. |
| `events[].learnerId` | string (uuid) | yes | The learner's Compass id, which the app already knows. |
| `events[].topicId` | string, matching `^[a-z0-9][a-z0-9-]{0,79}$` | no | A stable topic id. Ids never change meaning; a merged topic's id redirects. |
| `events[].phrase` | string, 1 to 200 characters | no | The learner's own words, when the app has no topic id. Stored and never logged; shown to the student's adults and given to Compass's own apps, never returned by this API. |
| `events[].phraseBy` | `learner` or `model`, default `learner` | no | `model` when a model wrote the phrase (an interest found in a discussion): matched, never saved as an alias. |
| `events[].type` | string, matching `^[a-z][a-z0-9_]{0,39}$` | yes | A registered evidence type owned by the calling app. |
| `events[].sourceRef` | string, 1 to 200 characters | yes | The app's own reference for the event; the same reference again changes nothing. |
| `events[].occurredAt` | string (date-time) | no | When it happened; defaults to now. Within the last 30 days, except on import. |
| `events[].weight` | number, -1 to 1 | no | On import only, the weight the app recorded. |
| `events[].replaceKey` | string, 1 to 200 characters | no | Only the newest of this app's events with the same key on the same topic counts (a learner changing a like to a dislike). |

## Example

```sh
curl -X POST "$COMPASS_URL/api/v1/interests/evidence" \
  -H "Authorization: Bearer $COMPASS_APP_KEY" \
  -H "Content-Type: application/json" \
  -d '{
  "events": [
    {
      "learnerId": "2917ac4a-d948-4e2d-acc2-9d3b2c6863cc",
      "topicId": "volcanoes",
      "type": "liked",
      "sourceRef": "article-812:liked"
    },
    {
      "learnerId": "2917ac4a-d948-4e2d-acc2-9d3b2c6863cc",
      "topicId": "sharks",
      "type": "chose_article",
      "sourceRef": "article-815:chosen"
    },
    {
      "learnerId": "2917ac4a-d948-4e2d-acc2-9d3b2c6863cc",
      "phrase": "deep sea creatures",
      "type": "onboarding",
      "sourceRef": "onboarding:1"
    }
  ]
}'
```

Compass answers `200`:

```json
{
  "results": [
    {
      "status": "new",
      "topicId": "volcanoes"
    },
    {
      "status": "new",
      "topicId": "sharks"
    },
    {
      "status": "new",
      "topicId": "deep-sea"
    }
  ]
}
```

## Answer `200`

What happened to each event, by position.

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `results` | list of objects | yes | One per event, in the order sent. |
| `results[].status` | `new` or `duplicate` or `refused` | yes | `new` (recorded), `duplicate` (the same `sourceRef` again; nothing changed) or `refused` (see `reason`). |
| `results[].topicId` | string | no | The topic the event landed on, when it did. A phrase that matched nothing has none until the topic map gains an alias for it. |
| `results[].reason` | string | no | Why an event was refused. |

## Errors

A call that fails answers with a problem: JSON with `title`, `status` and `detail`. What each status means is on [the app API](../api.md#errors) page.
