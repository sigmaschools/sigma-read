---
kind: explanation
reader: developer
description: Visits, parts, reports and the registry entry: the few ideas every Compass app is built on.
---

# How an app fits into Compass

> [!SUMMARY]
> - **One note in, reports out.** Compass opens your page with a few parameters and reads small JSON reports from it. Besides its registry entry, an app needs nothing else.
> - **Your app teaches; Compass keeps school:** accounts, storage, scheduling, time, XP and adult screens.
> - **A part is one finished unit of work.** Report it once, the moment it is finished.
> - **The registry entry is your app's rules as data.** XP is computed from it, unless your app reports its own ([XP](guides/xp.md)).

## Why the boundary is so small

An app that talks to a platform all session, through an SDK and callbacks, is hard to build and test, and breaks when the platform changes. So the line is as thin as it can be:

| Your app | Compass |
| --- | --- |
| Teaches, in whatever way suits its subject | Opens it at the right time, for the right student |
| Reads the note it was opened with | Writes that note: the day, the parts, your saved record, the student |
| Writes small reports as it goes | Checks it, keeps it, and turns it into XP and skill evidence |
| Needs no accounts, storage, scheduler or timer | Knows the student, keeps your `state` record, skips you when nothing is due, and measures time from the recording |
| Needs no screens for adults | Shows guides and guardians its own numbers, the same for every app |

So an app is an ordinary web page: build it with anything, test it with `compass app dev`, and it runs unchanged on every device.

## A visit

A student taps a subject on Compass's Today screen. Compass opens the subject's apps one after another, and each app's turn is one **visit** (a session, in Compass's records). Compass opens your `launchUrl` with:

| Parameter | What it tells you |
| --- | --- |
| `compass_contract` | The major version of the app contract Compass follows (`1`) |
| `compass_today` | The learner's day, `YYYY-MM-DD`. Use it rather than the device's clock for anything you schedule |
| `compass_parts` | The parts to run this visit, in order. Absent means your usual flow |
| `compass_state` | The record you last saved for this learner. Absent the first time |

After the `#`, Compass adds `compass_profile`: a signed note saying who the student is and what Compass knows about them. See [Knowing the student](guides/student.md).

A visit ends in one of three ways:

- **Your app finishes.** Your end screen appears, and the registry entry's `doneWhen` matches it. Compass leaves it up, then moves on.
- **The student leaves, or says they have finished.** Compass's bar has one X. If your app has an end screen, the X only offers "stop for now?". If it has none, the X asks "Finished with *your app*?", and the answer is how Compass learns the work is done. Either way Compass closes your page without telling you, so anything not yet reported is lost.
- **The subject's time runs out.** Compass waits for a question boundary first, so a student is never cut off mid-question.

Compass records the window during the visit (never passwords or hidden fields) and reviews the work afterwards. Your own reports rank above anything it reads off the screen.

## Parts

A **part** is one unit of your app's work: an operation, a set of words, a level, an article. Parts let a plan say what to run ("addition, division"), let a student who stopped pick up only what is missing, and earn most apps' XP. Report a part once, when it is fully finished, and never one the student stopped early.

## Reports

Everything your app tells Compass is a JSON block in your page:

```html
<script type="application/json" data-compass-report>
  {"kind":"part","part":"addition","status":"finished","correct":9,"wrong":1,"seconds":64}
</script>
```

| `kind` | Send it when | It gives the student and their adults |
| --- | --- | --- |
| `part` | A part is finished | XP, a row in the work log, and resuming where the student stopped |
| `state` | Your record of the learner changes | Your memory of the learner, and Compass skipping the app on days nothing is due |
| `level` | On screens where the learner's level shows | "Working at" on the student's Data screen and the guardian's page |
| `comprehension` | A reading discussion ends (reading apps) | A work-log row per article |

A report that breaks its schema is used as far as Compass can read it, and the problem is listed on the session. The [helper](reference/helper.md) writes reports for you and refuses broken ones.

## The registry entry

Your app's rules as data: the `compass.json` in your app's folder, added by a Compass admin.

```json
{
  "slug": "hello", "name": "Hello", "kind": "first-party",
  "launchUrl": "https://apps.example.org/hello/index.html", "allowedHosts": ["apps.example.org"],
  "signIn": "none", "doneWhen": { "selector": "#finished" },
  "awayAfterSeconds": 120, "masteryPercent": 85,
  "xp": { "unit": "set", "rate": 2, "scoreBands": [{ "fromPercent": 85, "share": 1 }, { "fromPercent": 70, "share": 0.5 }] }
}
```

A new version applies only to later sessions, so changing an XP rule never changes XP already earned. Why the rule lives here and not in your app is in [XP and the work log](guides/xp.md); every field is in the [registry entry reference](reference/registry-entry.md).

## Read next

- [Quickstart](quickstart.md): An empty folder to a working app in 15 minutes.
- [Three experiments that show the contract](examples.md): How Spell, Reading Test Prep and Handwriting use these ideas.
