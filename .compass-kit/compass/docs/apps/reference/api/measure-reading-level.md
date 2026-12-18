---
kind: reference
reader: developer
description: Estimate the reading level of up to 100 texts, on an approximate Lexile scale.
covers: schema/openapi.yaml
---

<!-- docgen writes this page from schema/openapi.yaml: change the schema and run `make generate`, never this page. -->

# Measure reading level

`POST /api/v1/reading-level/measure`

The shared reading-level measure (app contract section 17). Plain arithmetic on sentence length and how common the words are: no model call, nothing stored, and the texts are never logged. The level is an estimate, not a certified measure: a single text is good to about the `margin` either way. Answers by position. A text with no words has no `level`. With a `target`, the result also says how far off the text is and what to change. Any app key may call it; no scope is needed.

**Key:** any app key; no scope is needed.

## Request body

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `format` | `plain` or `markdown` | yes | What every text in the call is. `plain` is prose and nothing else; every line break ends a sentence, so a title or a list left in lowers the estimate. `markdown` has its headings, lists, tables and code left out and its inline markup removed before measuring. |
| `texts` | list of objects, 1 to 100 | yes | The texts to measure, each answered by position. |
| `texts[].id` | string, up to 200 characters | no | The app's own name for the text, handed back with its result. |
| `texts[].text` | string, up to 200000 characters | yes | The text itself. |
| `texts[].target` | integer, 200 to 1500 | no | The level the text was written for. The result then says how far off it is and what to change. |

## Example

```sh
curl -X POST "$COMPASS_URL/api/v1/reading-level/measure" \
  -H "Authorization: Bearer $COMPASS_APP_KEY" \
  -H "Content-Type: application/json" \
  -d '{
  "format": "plain",
  "texts": [
    {
      "id": "article-812",
      "text": "Bees are busy insects. They live together in a hive. Worker bees fly from flower to flower to collect nectar, and they turn it into honey.",
      "target": 700
    }
  ]
}'
```

Compass answers `200`:

```json
{
  "modelVersion": "1",
  "results": [
    {
      "id": "article-812",
      "level": 650,
      "display": "650L (approximate)",
      "margin": 150,
      "words": 26,
      "sentences": 3,
      "wordsPerSentence": 8.667,
      "wordCommonness": 5.523,
      "uncommonWordShare": 0.192,
      "unknownWordShare": 0,
      "uncommonWords": ["nectar", "hive", "insects"],
      "reliable": false,
      "warnings": [
        {
          "code": "short_text",
          "message": "fewer than 100 words: the estimate is noisy"
        },
        {
          "code": "few_sentences",
          "message": "fewer than 5 sentences: sentence length is poorly measured"
        }
      ],
      "target": {
        "level": 700,
        "difference": -50,
        "fromSentences": -175,
        "fromWords": 124,
        "wordsPerSentence": 11.333,
        "uncommonWordShare": 0.094,
        "advice": ["Sentences average 9 words; aim for about 11."]
      }
    }
  ]
}
```

## Answer `200`

One result per text, in the order sent.

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `modelVersion` | string | yes | The version of the fitted model that made every level in this answer. Store it with a level; a level from another version is not comparable until it is measured again. |
| `results` | list of objects | yes | One per text, in the order sent. |
| `results[].id` | string | no | The `id` sent with the text. |
| `results[].level` | integer | no | The estimated level to the nearest 10, on an approximate Lexile scale. Left out when the text has no words. Below zero for very easy text. |
| `results[].display` | string | no | The level as people should see it, such as "710L (approximate)". It is an estimate, never a certified measure. |
| `results[].margin` | integer | yes | How far the true level of a single text may reasonably be from `level`, either way. About four texts in five measured within it. |
| `results[].words` | integer | yes | Words measured. |
| `results[].sentences` | integer | yes | Sentences measured. |
| `results[].wordsPerSentence` | number | yes | The first input to the model. |
| `results[].wordCommonness` | number | yes | The second input, the mean commonness of the words on the Zipf scale (log10 of uses per billion words). Higher is easier. |
| `results[].uncommonWordShare` | number | yes | The share of words, 0 to 1, outside about the 5,000 most common. |
| `results[].unknownWordShare` | number | yes | The share of words, 0 to 1, the word list does not have at all. |
| `results[].uncommonWords` | list of strings | yes | Up to ten of the uncommon words, rarest first. |
| `results[].reliable` | boolean | yes | False when any warning applies. |
| `results[].warnings` | list of objects | yes | Why the level may be less reliable than usual. |
| `results[].warnings[].code` | string | yes | One of `no_words`, `short_text`, `few_sentences`, `long_sentences`, `unknown_words`, `outside_range`, `mostly_left_out`; more may be added. |
| `results[].warnings[].message` | string | yes | The warning in words. |
| `results[].leftOut` | object | no | What a Markdown text held that was not measured. Left out when nothing was. |
| `results[].leftOut.headings` | integer | yes | Headings not measured. |
| `results[].leftOut.listItems` | integer | yes | List items not measured. |
| `results[].leftOut.tableRows` | integer | yes | Table rows not measured. |
| `results[].leftOut.codeBlocks` | integer | yes | Code blocks not measured. |
| `results[].leftOut.words` | integer | yes | Words in all of these. |
| `results[].target` | object | no | The text against the target sent with it. Left out when no target was sent or the text has no level. |
| `results[].target.level` | integer | yes | The measured level, as in the result. |
| `results[].target.difference` | integer | yes | The measured level less the target. Above zero, the text is harder than wanted. |
| `results[].target.fromSentences` | integer | yes | How much of the difference comes from sentence length, in L. |
| `results[].target.fromWords` | integer | yes | How much comes from vocabulary, in L. |
| `results[].target.wordsPerSentence` | number | yes | The average sentence length to aim for. |
| `results[].target.uncommonWordShare` | number | yes | The share of uncommon words to aim for. |
| `results[].target.advice` | list of strings | yes | What to change, most important first, in words a writer or a model can follow. Empty when the text is within 50L of the target. |

## Errors

A call that fails answers with a problem: JSON with `title`, `status` and `detail`. What each status means is on [the app API](../api.md#errors) page.
