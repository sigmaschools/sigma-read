---
kind: reference
reader: developer
description: Every field of the student profile an app receives, generated from the server's code.
covers: server/profile/profile.go
---

# The student profile

What Compass tells a first-party app about the student at launch, as `compass.profile` in the page or `student` in the signed note (`compass.profileToken`). How to read and check it: [Knowing the student](../guides/student.md). The rules: [app contract, section 1.1](../../../APP-CONTRACT.md).

```json
{
  "id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
  "name": "Avery Example",
  "grade": "5",
  "levels": [{ "subject": "math", "scale": "course", "value": 53, "course": "Grade 5 math", "setAt": "2026-11-09T15:00:00Z" }],
  "testScores": [{ "source": "map_growth", "subject": "reading", "score": 212, "percentile": 61, "testDate": "2026-09-10", "term": "fall" }],
  "placements": [{ "subject": "math", "grade": "5", "source": "test" }],
  "interests": [{ "topic": "volcanoes", "label": "Volcanoes", "words": ["how lava turns into rock"] }],
  "recentWork": [{ "day": "2026-11-10", "app": "spell", "subject": "writing", "kind": "set", "title": "Words ending in -tion", "correct": 9, "wrong": 1, "xp": 2 }],
  "goal": { "subject": "Writing", "targetXp": 6, "unit": "set", "rate": 2, "units": 3 }
}
```

Every list is present and may be empty. The note is at most two days old: a device that slept longer opens your app with no profile until it fetches a new one.

Generated from `server/profile`, the code that signs the note:

<!-- generated: profile -->

| Field | Type | Always there | Meaning |
| --- | --- | --- | --- |
| `id` | string (uuid) | yes | The student's id in Compass, the same as the note's `sub`. It never changes: key an account by it. |
| `name` | string | yes | The name to greet the student by. |
| `grade` | string | no | The student's school grade (`K`, `1` to `12`), when an adult gave one. |
| `levels` | list of objects | yes | What apps reported with `level` reports, one per subject and scale. A student new to Compass has none. |
| `levels[].subject` | string | yes | `reading`, `math` or another subject. |
| `levels[].scale` | string | yes | The level's scale, as the app reported it (`lexile`, `course`). |
| `levels[].value` | number | yes | The level on that scale. |
| `levels[].course` | string | no | The course's name, for `course`. |
| `levels[].setAt` | string (date-time) | yes | When the level last changed. |
| `testScores` | list of objects | yes | Results from assessments outside Compass, newest first. When one and an app disagree about a level, the test is the better guide. |
| `testScores[].source` | string | yes | The test, such as `map_growth`. |
| `testScores[].subject` | string | yes | The subject tested. |
| `testScores[].score` | integer | yes | The test's own score. |
| `testScores[].percentile` | integer | no | The score's percentile, when the test gives one. |
| `testScores[].testDate` | string | yes | The day of the test (YYYY-MM-DD). |
| `testScores[].term` | string | no | The test's season (`fall`, `winter`, `spring`), when it has one. |
| `placements` | list of objects | yes | Where the student starts in each subject of the knowledge graph (since contract 1.39): a grade, from their newest outside test score, Compass's diagnostic or the grade an adult gave them, in that order. An app that sets a starting level uses it before the school grade. Empty until the record's first nightly build. |
| `placements[].subject` | string | yes | The graph's subject (`math`, `reading`). |
| `placements[].grade` | string | yes | The grade the student starts at (`K` to `12`). |
| `placements[].source` | string | yes | `test`, `diagnostic`, `grade` or `course` (a finished grade's course, used when it places higher than the others). |
| `interests` | list of objects | yes | Up to five, strongest first. A topic the student or an adult turned off is never included. |
| `interests[].topic` | string | yes | The topic's id in the topic map. |
| `interests[].label` | string | yes | The topic's name. |
| `interests[].words` | list of strings | yes | Up to three phrases recorded for the topic, newest first. Treat them as hints about what the student cares about, not quotes to show back. |
| `recentWork` | list of objects | yes | The last 14 days of the work log from every app, newest first, at most 30 units (profileRecentWorkDays and profileRecentWorkMax in server/httpapi). |
| `recentWork[].day` | string | yes | The student's local day it was finished (YYYY-MM-DD). |
| `recentWork[].app` | string | yes | The app's slug. |
| `recentWork[].subject` | string | yes | The subject it counted toward. |
| `recentWork[].kind` | string | yes | What the app calls one unit (`set`, `article`). |
| `recentWork[].title` | string | no | The unit's title, when it has one. |
| `recentWork[].correct` | integer | no | The answers marked right, when it had any. |
| `recentWork[].wrong` | integer | no | The answers marked wrong, when it had any. |
| `recentWork[].xp` | number | yes | What it earned. |
| `recentWork[].level` | number | no | The text's Lexile measure, for reading work. |
| `goal` | object | no | The day's goal of the subject this app runs in (since contract 1.11), different in each app's note; absent when the subject has no target, or when the app has a switched-on step in more than one of the student's subjects. |
| `goal.subject` | string | yes | The subject's name as the student's plan shows it. |
| `goal.targetXp` | integer | yes | The whole day's target, not what is left: count what the student finished today yourself, and show your end screen at it. |
| `goal.unit` | string | no | The registry entry's xp unit. |
| `goal.rate` | number | no | The registry entry's XP per unit. |
| `goal.units` | integer | no | How many units reach the target if each earns the full rate. |

<!-- end generated -->
