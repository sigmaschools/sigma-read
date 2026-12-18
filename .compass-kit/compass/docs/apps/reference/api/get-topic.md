---
kind: reference
reader: developer
description: One topic with its ancestors, children, descendants and neighbours.
covers: schema/openapi.yaml
---

<!-- docgen writes this page from schema/openapi.yaml: change the schema and run `make generate`, never this page. -->

# Get a topic

`GET /api/v1/interests/topics/{topicId}`

Follows redirects; `redirectedFrom` names the id asked for when it was merged.

**Key:** an app key with the `read` scope.

## Parameters

| Parameter | In | Required | Type | Meaning |
| --- | --- | --- | --- | --- |
| `topicId` | path | yes | string, matching `^[a-z0-9][a-z0-9-]{0,79}$` | A topic's id in the topic map. |

## Example

```sh
curl "$COMPASS_URL/api/v1/interests/topics/volcanoes" \
  -H "Authorization: Bearer $COMPASS_APP_KEY"
```

Compass answers `200`:

```json
{
  "topic": {
    "id": "volcanoes",
    "label": "Volcanoes",
    "parentId": "geology",
    "kind": "topic",
    "minGrade": 0,
    "related": {
      "dinosaurs": 1,
      "earthquakes": 1
    }
  },
  "ancestors": ["geology", "nature-earth"],
  "children": ["mount-vesuvius", "yellowstone"],
  "descendants": ["mount-vesuvius", "yellowstone"],
  "siblings": ["caves", "earthquakes", "rocks-minerals"],
  "related": ["dinosaurs", "earthquakes"]
}
```

## Answer `200`

The topic.

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `topic` | object | yes | One topic of the topic map. |
| `topic.id` | string | yes | The topic's id, stable for good. |
| `topic.label` | string | yes | Its name. |
| `topic.parentId` | string | no | The topic it sits under; absent for a domain. |
| `topic.kind` | `domain` or `group` or `topic` or `thing` | yes | Its place in the map, from the broadest (`domain`) to the most specific (`thing`). |
| `topic.minGrade` | integer | yes | The lowest grade it suits (0 is kindergarten). |
| `topic.wikidata` | string | no | The matching Wikidata item, when there is one. |
| `topic.related` | map of numbers | no | Related topic ids with weights, 0 to 1. |
| `redirectedFrom` | string | no | The id asked for, when it was merged into this topic. |
| `ancestors` | list of strings | yes | Parent first, up to the domain. |
| `children` | list of strings | yes | Topics directly under it. |
| `descendants` | list of strings | yes | Every topic under it. |
| `siblings` | list of strings | yes | Topics with the same parent. |
| `related` | list of strings | yes | Related topics, strongest first. |

## Errors

A call that fails answers with a problem: JSON with `title`, `status` and `detail`. What each status means is on [the app API](../api.md#errors) page.
