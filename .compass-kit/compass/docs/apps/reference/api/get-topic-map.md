---
kind: reference
reader: developer
description: The approved topic map, cacheable with an ETag.
covers: schema/openapi.yaml
---

<!-- docgen writes this page from schema/openapi.yaml: change the schema and run `make generate`, never this page. -->

# Get the topic map

`GET /api/v1/interests/topics`

**Key:** an app key with the `read` scope.

## Example

```sh
curl "$COMPASS_URL/api/v1/interests/topics" \
  -H "Authorization: Bearer $COMPASS_APP_KEY"
```

Compass answers `200`:

```json
{
  "version": "\"3d60be75d3899e400d4544e9\"",
  "topics": [
    {
      "id": "3d-printing",
      "label": "3D printing",
      "parentId": "technology",
      "kind": "topic",
      "minGrade": 0
    },
    {
      "id": "acting",
      "label": "Acting",
      "parentId": "theater-dance",
      "kind": "thing",
      "minGrade": 0
    }
  ],
  "redirects": {}
}
```

## Answer `200`

The map.

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `version` | string | yes | Same as the ETag. |
| `topics` | list of objects | yes | Every approved topic. |
| `topics[].id` | string | yes | The topic's id, stable for good. |
| `topics[].label` | string | yes | Its name. |
| `topics[].parentId` | string | no | The topic it sits under; absent for a domain. |
| `topics[].kind` | `domain` or `group` or `topic` or `thing` | yes | Its place in the map, from the broadest (`domain`) to the most specific (`thing`). |
| `topics[].minGrade` | integer | yes | The lowest grade it suits (0 is kindergarten). |
| `topics[].wikidata` | string | no | The matching Wikidata item, when there is one. |
| `topics[].related` | map of numbers | no | Related topic ids with weights, 0 to 1. |
| `redirects` | map of strings | yes | Merged ids and the ids they now mean. |

## Errors

A call that fails answers with a problem: JSON with `title`, `status` and `detail`. What each status means is on [the app API](../api.md#errors) page.
