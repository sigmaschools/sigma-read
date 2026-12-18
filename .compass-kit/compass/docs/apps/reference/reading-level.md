---
kind: reference
reader: developer
description: Measure a text's reading level and get writing guidance for a target level.
---

# Reading level reference

The shared reading-level measure (app contract section 17, since 1.17). Your app's server sends text and gets back an estimated reading level on an approximate Lexile scale, or sends a target level and gets back what a writer should aim at. It is arithmetic, so it answers in milliseconds and costs nothing a call. Use it instead of a formula of your own, so your levels mean the same as every other app's.

Call it from your server with your app key (`Authorization: Bearer cak_…`), never from a page a learner's browser loads. Any app key works; no scope is needed.

## Measure texts

```
POST /api/v1/reading-level/measure
{
  "format": "markdown",
  "texts": [
    { "id": "article-812", "text": "# Bees at Work\n\nBees are busy insects. …", "target": 700 }
  ]
}
```

| Field | Meaning |
| --- | --- |
| `format` | Required. `"plain"`: prose and nothing else; every line break ends a sentence, so leave titles and lists out. `"markdown"`: headings, lists, tables and code are left out for you and inline markup is removed |
| `texts` | 1 to 100 texts; the whole request at most 1 MB |
| `texts[].text` | Required. At most 200,000 characters |
| `texts[].id` | Your own name for the text, at most 200 characters, handed back |
| `texts[].target` | The level the text was written for, 200 to 1500. Adds `target` to the result |

```
{
  "modelVersion": "1",
  "results": [
    {
      "id": "article-812",
      "level": 380,
      "display": "380L (approximate)",
      "margin": 150,
      "words": 125,
      "sentences": 17,
      "wordsPerSentence": 7.353,
      "wordCommonness": 5.883,
      "uncommonWordShare": 0.088,
      "unknownWordShare": 0,
      "uncommonWords": ["hive", "insects", "wax"],
      "reliable": true,
      "warnings": [],
      "leftOut": { "headings": 1, "listItems": 0, "tableRows": 0, "codeBlocks": 0, "words": 3 },
      "target": {
        "level": 700,
        "difference": -320,
        "fromSentences": -287,
        "fromWords": -29,
        "wordsPerSentence": 11.333,
        "uncommonWordShare": 0.094,
        "advice": ["Sentences average 7 words; aim for about 11.", "Use some less common words in place of the most everyday ones."]
      }
    }
  ]
}
```

Results come back in the order sent. A text with no words has no `level`, `display` or `target`, and a `no_words` warning.

| Field | Meaning |
| --- | --- |
| `level` | The estimate to the nearest 10. Can be below zero for very easy text |
| `display` | Show this, or call the number an estimated reading level. It is not a certified Lexile measure and must not be shown as one |
| `margin` | A single text's true level may reasonably be this far from `level`, either way |
| `wordsPerSentence`, `wordCommonness` | The two inputs. Commonness is the mean of the words' Zipf values; higher is easier |
| `uncommonWordShare`, `uncommonWords` | The share of words outside about the 5,000 most common, and up to ten of them, rarest first. Names count. A plural or verb form of an everyday word ("foods", "visits") counts in the share but is not listed |
| `reliable`, `warnings` | `reliable` is false when any warning applies |
| `leftOut` | Markdown only, and only when something was left out |
| `target.difference` | Level less target. Above zero: harder than wanted |
| `target.fromSentences`, `target.fromWords` | How much of the difference each input accounts for, in L. They add up to the difference before `level` was rounded, so they can be a few L off it |
| `target.advice` | What to change, most important first. Empty when the level is less than 50L from the target. Written to be put in a model prompt as it is |

**Warnings**

| Code | Meaning |
| --- | --- |
| `no_words` | Nothing to measure: no words, or only numbers |
| `short_text` | Fewer than 100 words: the estimate is noisy |
| `few_sentences` | Fewer than 5 sentences |
| `long_sentences` | Over 40 words a sentence: missing punctuation or a list |
| `unknown_words` | Over 15% of the words are not in the word list: many names or special terms, or not English |
| `outside_range` | The estimate is under 200L or over 1500L, where the model had too few passages to learn from |
| `mostly_left_out` | Most of a Markdown text was headings, lists, tables or code |

More codes may be added; ignore one you do not know.

## Guidance for a target

```
GET /api/v1/reading-level/guidance?target=700

{
  "modelVersion": "1",
  "target": 700,
  "wordsPerSentence": { "aim": 11.333, "from": 10.48, "to": 12.275 },
  "wordCommonness": 5.815,
  "uncommonWordShare": 0.094,
  "summary": "Aim for about 11 words a sentence on average (between 10 and 12). Use mostly everyday words: about 9 in every 100 words can be less common ones."
}
```

`target` is from 200 to 1500. `from` and `to` are the sentence lengths that would measure 50L under and over the target with the same vocabulary. Put `summary` in your writer's prompt.

## Using it well

- **Write, measure, rewrite once.** Ask for guidance, write, measure with the `target`. If the text is 150L or more off, send it back to the writer once with `advice`. Do not loop: one text is only good to about ±150L, so chasing 50L is chasing noise.
- **Store `modelVersion` with every level.** When it changes, measure your stored texts again; it is free.
- **Carry on when it is down.** Give a call a short timeout (5 seconds for a full batch, 2 for one text) and on any failure publish the text unmeasured. Never fall back to your own formula.
- **Numbered paragraphs are a list.** In Markdown, an article written as "1. …", "2. …" paragraphs is left out whole. Send its paragraphs without the numbers.
- **Text for learners only.** Do not send what a learner wrote or said.
