---
kind: how-to
reader: developer
description: Bring an app you can't change into Compass: Compass opens it, fills in saved logins and reads results off its screens.
---

# Connecting an existing app

An app you can't change can still run inside Compass: Compass opens it, fills in the learner's saved login, and reads results off its screens. You write only a registry entry, with `"kind": "third-party"`.

## What the entry needs

| Field | For an existing app |
| --- | --- |
| `launchUrl`, `allowedHosts` | The start page, and every host a student reaches as a page |
| `signIn`, `loginPaths` | `password` when the app has its own accounts. An admin saves each learner's login once; Compass fills it in on those paths only, and the student never sees it |
| `doneWhen` | The app's own finished screen, if it can be recognised |
| `aiContext` | How the app shows questions, marks and its finished screen, for Compass's review of the recording |
| `hints` | Patterns for what Compass can read from the page's text |
| `xp` | `"unit": "xp"` when the app shows its own XP (Compass reads it and applies `rate`), or a per-completion unit |

Every field, and every hint with the named groups it needs, is in the [registry entry reference](../reference/registry-entry.md).

## Writing the patterns

Each hint is a JavaScript regular expression matched against the page's visible text, with named groups written `(?<name>…)`. Compass's matcher has no lookahead, lookbehind or backreferences; an entry whose pattern does not compile there, or lacks a group it needs, is refused when saved, naming the hint.

Write only the hints your app has something to read for. The most useful are `feedback.correct` and `feedback.wrong` (a whole line such as `^Correct$`, which also marks where one question ends) and `quiz` (a timed quiz that the time cap waits for). Copy the app's text exactly, curly apostrophes included (`['’]` matches both).

## Check it on staging

Without reports, Compass reads results from the recording and the page text, which works best for an app with clear marks and a finished screen. Run the app on staging with a test learner's account and read the session's results. When a pattern was wrong, an admin fixes the entry and has the session reviewed again; fixed reading patterns reach past sessions without changing anyone's XP.

## Rules for someone else's app

- Use a test learner's account on the app, never a real student's.
- Don't run automated answering in an app you don't control unless its makers agree: wrong answers can cost a learner progress there.
- When an app's makers want to work with Compass, the first-party path is better: their reports replace reading the screen.
