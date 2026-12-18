---
kind: reference
reader: developer
description: Every compass app command: init, dev, check, helper, voice and skills.
covers: cmd/compass/app.go
---

# `compass app` reference

The developer commands of the `compass` command. None of them changes anything outside your app's folder. `compass app help` prints this summary, generated here from the command itself:

<!-- generated: cli -->

```text
compass app: build a Compass app

  compass app init <folder> [--id my-app]   start a new app in <folder>
  compass app dev [folder] [--port 4400]     run the app as Compass does, with a panel of what Compass sees
  compass app check [folder] [--reports f]  check the app without a browser (for its CI); exits 1 on a problem
  compass app helper                         print compass-app.js, the optional browser helper
  compass app voice <folder>                 put the voice kit and its recognizer files in <folder>, to host them yourself
  compass app skills [--grade 4] [words]     list the knowledge graph's skills in a grade, or that mention every word
  compass app skill <id>                     one skill: what it is, sample questions, what it needs and what it opens

The folder defaults to the current one. Docs: compass/docs/apps/ in the Compass repository.
```

<!-- end generated -->

## `compass app init [folder] [--id <slug>]`

Starts a new app in `[folder]` (the current folder when absent): `index.html`, `compass-app.js`, the UI kit in `ui/` (`tokens.css`, `compass-ui.css` and the Inter typeface; see [the design guidelines](../../design/README.md)), `compass.json`, `README.md` and `.gitignore`. The id defaults to the folder's name, and must be lowercase letters, digits and dashes. A file that is already there, such as the `README.md` a new repository came with, is kept and listed as skipped. A folder that already has a `compass.json` is refused: it is an app already.

## `compass app dev [folder] [--port 4400]`

Serves the app the way Compass runs it, at http://localhost:4400/ (localhost only), beside a panel that shows what Compass sees.

| Control | What it does |
| --- | --- |
| **Launch** | Opens the app with `compass_contract`, `compass_today`, the parts owed today and the saved record |
| **Done** | Ends the visit as a student's Done does, and shows the XP, finished parts, report problems, saved record and work-log row Compass would record |
| **Next day** | Moves the learner's day forward one day |
| *Plan step's parts* | The parts a guide put in the plan (`compass_parts` before due dates are applied) |
| **Start over** | Clears the record, the day and the history |

The app is served under `/app/`. Every HTML page gets AppBridge (the script once called the page agent) at the top of its `<head>`, installed with your `compass.json`. `compass.json` is read again at every launch, so edits show without a restart. The tool's own state lives in `.compass/` in your folder (`init` adds it to `.gitignore`).

Reading the panel:

- **AppBridge: version N** means Compass's reader is running in your page. "Not running" means the page didn't load.
- **Page errors** lists the app's own script errors, unhandled promise rejections and `console.error` lines (where `compass-app.js` explains a report it refused), each with how often it happened. Only the dev tool catches these; in Compass they are in no report.
- **The XP line** under the total says how it was reached. `completion` is the full rate for each finished part, and `partial` means at least one part scored below the top score band, even when that comes to 0 XP. `2 × 2 set` means two parts at a rate of 2 XP, counted as sets.
- **Saved record** shows N characters, the length of your last `saveState` string, with any due dates. The most is 8,000.
- **Next day** ends an open visit first, as Done would. A visit that finished no part is listed as "nothing finished".
- **History** lists each visit, newest first. It is kept in `.compass/` until **Start over**.

The XP and work log come from the same code the Compass server runs. The one thing the dev tool can't do is the model's review of a recording, which matters only for an app that doesn't report its parts.

## `compass app check [folder] [--reports reports.json]`

Checks the app without a browser, for its CI: `compass.json` against the registry schema, `compass-app.js` against the kit's current helper (advice only; the helper is optional), and, with `--reports`, each report in a JSON list against the contract. Prints `ok`, `warn` or `FAIL` per line and exits 1 when anything fails; a `compass.json` that isn't valid JSON for the entry, or a reports file that isn't a list, is one `FAIL` line.

## `compass app helper`

Prints `compass-app.js`, for copying the newest helper into an existing app.

## `compass app voice <folder>`

Fills `<folder>` with the voice kit and what it loads: `compass-voice.js`, the speech recognizer and its language model (about 45 MB in all). Each download is checked against a pinned checksum when it is fetched; a file already in the folder is not checked again, so empty the folder to start over. For an app that serves the kit from its own host instead of the Compass server; see [Voice](../guides/voice.md). Files already there are kept, so a second run is quick; `compass-voice.js` is always written again.

## `compass app skills [--grade <grade>] [words]`

Lists skills of the knowledge graph: those in a grade (`K`, or `1` to `12`; `9` is Algebra 1), those that mention every word in their id, name, unit or description, or both. One line a skill: id, grade, name. It reads the map built into the command, so it needs no network. See [Teaching skills from the knowledge graph](../guides/skills.md).

## `compass app skill <id>`

Prints one skill: its name, grade and unit, what a student who has it can do, sample questions with answers, what it needs first, what it practises, and which skills need it. An id that was replaced prints the skill that replaced it.
