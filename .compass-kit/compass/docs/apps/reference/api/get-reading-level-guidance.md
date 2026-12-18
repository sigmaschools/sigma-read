---
kind: reference
reader: developer
description: What a writer aims at to land on a target level.
covers: schema/openapi.yaml
---

<!-- docgen writes this page from schema/openapi.yaml: change the schema and run `make generate`, never this page. -->

# Get writing guidance for a level

`GET /api/v1/reading-level/guidance`

The measure run backwards (app contract section 17): the average sentence length and the share of less common words that a text of the target level typically has, with a sentence that says so for a person or a model prompt. Any app key may call it; no scope is needed.

**Key:** any app key; no scope is needed.

## Parameters

| Parameter | In | Required | Type | Meaning |
| --- | --- | --- | --- | --- |
| `target` | query | yes | integer, 200 to 1500 | The level to write for. |

## Example

```sh
curl "$COMPASS_URL/api/v1/reading-level/guidance?target=700" \
  -H "Authorization: Bearer $COMPASS_APP_KEY"
```

Compass answers `200`:

```json
{
  "modelVersion": "1",
  "target": 700,
  "wordsPerSentence": {
    "aim": 11.333,
    "from": 10.48,
    "to": 12.275
  },
  "wordCommonness": 5.815,
  "uncommonWordShare": 0.094,
  "summary": "Aim for about 11 words a sentence on average (between 10 and 12). Use mostly everyday words: about 9 in every 100 words can be less common ones."
}
```

## Answer `200`

The guidance.

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `modelVersion` | string | yes | The version of the fitted model the guidance comes from. |
| `target` | integer | yes | The target level asked for. |
| `wordsPerSentence` | object | yes | The average sentence length to aim for, with the range around it. |
| `wordsPerSentence.aim` | number | yes | The average sentence length to aim for. |
| `wordsPerSentence.from` | number | yes | The length that would measure 50L under the target with the same vocabulary. |
| `wordsPerSentence.to` | number | yes | The length that would measure 50L over it. |
| `wordCommonness` | number | yes | The mean word commonness to aim for (the model's second input). |
| `uncommonWordShare` | number | yes | The share of words, 0 to 1, outside about the 5,000 most common that usually goes with it. The easier of the two to act on. |
| `summary` | string | yes | The same in a sentence or two, for a person or a model prompt. |

## Errors

A call that fails answers with a problem: JSON with `title`, `status` and `detail`. What each status means is on [the app API](../api.md#errors) page.
