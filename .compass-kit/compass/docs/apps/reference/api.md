---
kind: reference
reader: developer
description: The calls an app's server can make to Compass with its app key, with the key, the learners it reaches and the errors.
covers: schema/openapi.yaml
---

# The app API

The calls an app's own server can make to Compass with an app key. An app needs none of them to run in Compass: they are for an app that wants a learner's interests, reports work done outside Compass, or measures the reading level of text it writes.

- **Key.** Send `Authorization: Bearer cak_…`. A Compass admin issues one key per app, with the scopes it needs (`read`, `write`, `controls`, `import`). Every call is logged.
- **Which learners.** A key reaches only learners who are in a school now and whose plan names the app. Any other learner id gets the same answer as an id that does not exist.
- **When Compass is down.** Give each read a short timeout (2 seconds) and, on any error, carry on without it.

Each call has a page with its parameters, its fields and an example that runs against Compass in its tests. The pages and the list below are generated from `schema/openapi.yaml`. The full list of Compass's calls, most of them for Compass's own apps, is in [the API index](../../how/api.md).

<!-- generated: app-api -->

## Interests

| Call | Method and path | Key scope | What it does |
| --- | --- | --- | --- |
| [Record interest evidence](api/record-interest-evidence.md) | `POST /api/v1/interests/evidence` | `write` | Record interest evidence, up to 500 events, idempotently. |
| [Import earlier evidence](api/import-interest-evidence.md) | `POST /api/v1/interests/import` | `import` | A one-time bulk load of an app's earlier evidence, idempotent. |
| [Get many learners' interests](api/get-many-learner-interests.md) | `POST /api/v1/interests/learners` | `read` | Interests for many learners at once (for nightly planning). |
| [Get a learner's interests](api/get-learner-interests.md) | `GET /api/v1/interests/learners/{learnerId}` | `read` | A learner's interests, strongest first. |
| [Get interest context for a prompt](api/get-interest-context.md) | `GET /api/v1/interests/learners/{learnerId}/context` | `read` | A short interest summary to put in a model prompt. |
| [Remove, restore or turn down a topic](api/control-interest.md) | `POST /api/v1/interests/learners/{learnerId}/controls` | `controls` | An adult removes or restores a topic, or the learner says "not anymore". |
| [List your evidence for a learner](api/list-own-evidence.md) | `GET /api/v1/interests/learners/{learnerId}/evidence` | `read` | The evidence the calling app recorded for a learner. |
| [Suggest new topics](api/explore-for-learner.md) | `GET /api/v1/interests/learners/{learnerId}/explore` | `read` | Topics near a learner's strongest interests that they have no view on yet. |
| [Rank items for a learner](api/rank-for-learner.md) | `POST /api/v1/interests/learners/{learnerId}/rank` | `read` | Rank candidate items, each tagged with topic ids, for a learner. |
| [Explain an interest score](api/explain-interest.md) | `GET /api/v1/interests/learners/{learnerId}/topics/{topicId}/explain` | `read` | The evidence behind a learner's score on one topic. |
| [Match phrases to topics](api/resolve-interest-phrases.md) | `POST /api/v1/interests/resolve` | `read` | Match phrases to topic ids, with confidence. |
| [Get the topic map](api/get-topic-map.md) | `GET /api/v1/interests/topics` | `read` | The approved topic map, cacheable with an ETag. |
| [Get a topic](api/get-topic.md) | `GET /api/v1/interests/topics/{topicId}` | `read` | One topic with its ancestors, children, descendants and neighbours. |

## Reading level

| Call | Method and path | Key scope | What it does |
| --- | --- | --- | --- |
| [Get writing guidance for a level](api/get-reading-level-guidance.md) | `GET /api/v1/reading-level/guidance` | any | What a writer aims at to land on a target level. |
| [Measure reading level](api/measure-reading-level.md) | `POST /api/v1/reading-level/measure` | any | Estimate the reading level of up to 100 texts, on an approximate Lexile scale. |

## Work outside Compass

| Call | Method and path | Key scope | What it does |
| --- | --- | --- | --- |
| [Report work done outside Compass](api/report-outside-work.md) | `POST /api/v1/apps/learners/{learnerId}/outside-work` | `write` | Report a unit of work a learner finished in the app outside Compass. |

<!-- end generated -->

## Errors

A call that fails answers with a problem: JSON with `title`, `status` and `detail`, where `detail` says what was wrong in words.

| Status | Means |
| --- | --- |
| `400` | The request breaks a rule on the call's page: a missing field, a value out of range, a body that is not JSON, work reported as finished more than 7 days ago. |
| `401` | No key was sent, Compass does not know it, or it was revoked. |
| `403` | The key lacks the scope the call needs, or the call is not one an app key may make. |
| `404` | A learner the key cannot reach, or a topic that does not exist. |
| `413` | The body is larger than Compass accepts. Send fewer events or texts at a time. |
| `503` | That part of Compass is not running. Carry on without it. |
