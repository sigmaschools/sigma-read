---
kind: reference
reader: developer
description: The evidence the calling app recorded for a learner.
covers: schema/openapi.yaml
---

<!-- docgen writes this page from schema/openapi.yaml: change the schema and run `make generate`, never this page. -->

# List your evidence for a learner

`GET /api/v1/interests/learners/{learnerId}/evidence`

Only the calling app's own events, newest first, up to 2000, superseded ratings included. An event whose words match no topic yet has no topicId. Never a learner's words, another app's events or a control recorded in Compass. Whether a topic is removed or rejected now is in the interests call, not here.

**Key:** an app key with the `read` scope.

## Parameters

| Parameter | In | Required | Type | Meaning |
| --- | --- | --- | --- | --- |
| `learnerId` | path | yes | string (uuid) | The learner's Compass id. |

## Example

```sh
curl "$COMPASS_URL/api/v1/interests/learners/2917ac4a-d948-4e2d-acc2-9d3b2c6863cc/evidence" \
  -H "Authorization: Bearer $COMPASS_APP_KEY"
```

Compass answers `200`:

```json
{
  "events": [
    {
      "topicId": "volcanoes",
      "type": "liked",
      "sourceRef": "article-812:liked",
      "occurredAt": "2026-12-14T16:05:12Z",
      "weight": 0.3
    },
    {
      "topicId": "dinosaurs",
      "type": "onboarding",
      "sourceRef": "onboarding-2025-09",
      "occurredAt": "2025-09-02T15:00:00Z",
      "weight": 0.8
    }
  ]
}
```

## Answer `200`

The app's events for the learner.

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `events` | list of objects, up to 2000 | yes | Newest first. |
| `events[].topicId` | string | no | The topic the event counts for now (a merged topic's id is followed). Left out when it counts for none. |
| `events[].type` | string | yes | The evidence type. |
| `events[].sourceRef` | string | yes | The app's own reference for the event. |
| `events[].occurredAt` | string (date-time) | yes | When it happened. |
| `events[].weight` | number | yes | As recorded, or the type's registered weight. |

## Errors

A call that fails answers with a problem: JSON with `title`, `status` and `detail`. What each status means is on [the app API](../api.md#errors) page.
