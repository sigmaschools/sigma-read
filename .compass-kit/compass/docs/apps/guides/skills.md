---
kind: how-to
reader: developer
description: Tie your items to skills in the knowledge graph, so the work a student does moves their mastery graph.
covers: appkit/skills.go
---

# Teaching skills from the knowledge graph

Compass's knowledge graph lists what a student learns in mathematics and reading, kindergarten to grade 12, with what each skill needs first. Build from it and you get a skill small enough for one short lesson, a clear test of whether a student has it, and the order to teach in. It is optional: an app that reports as the [app contract](../../../APP-CONTRACT.md) says works whatever it teaches.

## Look a skill up

```sh
compass app skills --grade 3 multiplication     # by grade, words or both
compass app skill math.muldiv.times-2            # everything about one skill
```

One skill gives you its description; what **a student who has it** can do (your definition of done); sample questions with answers (to size it, not a question bank); what it **needs** first, those marked "check first" being the likeliest cause when a student struggles; what it **practises** and what **needs** it; and its grade and unit. The grade is a marker, not a gate. The same data is JSON in `compass/knowledgegraph/data/subjects/`, and its [README](../../../knowledgegraph/README.md) defines every field.

## Design from it

1. **Choose skills, not a topic.** "Fractions" is about ninety skills over six grades. Five taught well beat fifty touched.
2. **Teach in the order of the needs.** Units are only chapters; don't make a student finish one before starting the next.
3. **Start a student where they are.** Use their placement ([Knowing the student](student.md)), and when they miss a skill's first questions, step down to a need marked "check first", not to the start of your app.
4. **Decide what mastery means, and say it.** One right answer is not a skill mastered: rest it on success on a later day, and show it with a `mastery` report.
5. **Keep a question to one skill.** A question that needs two new skills tells nobody which is missing.

## Name the skill a question practised

Give each `part` item the skill's id as its `skill`:

```js
compass.finishPart({
  part: "times-2",
  items: [{ id: "2x7", skill: "math.muldiv.times-2", prompt: "2 × 7 = ?", answer: "14", correct: true }],
});
```

Compass then counts the answer toward that skill on the student's mastery graph, which guides and guardians see. A question that fits no skill gets your own stable name; don't bend it to the nearest id. Items in a `mastery` report can carry `skill` too (contract 2.2).

## Ids last

An id never changes its meaning. A renamed, merged or split skill's old id points to what replaced it, `compass app skill` follows the trail, and an app still sending a retired id still counts. Something missing or wrong in the graph: open an issue naming the skill id.
