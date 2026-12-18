---
kind: reference
reader: developer
description: Every field of compass.json, the entry that tells Compass about your app.
covers: schema/openapi.yaml
---

# The registry entry (`compass.json`)

An app's rules as data, exactly as a Compass admin writes them to Compass. The schema is `RegistryEntry` in `schema/openapi.yaml`, also published as `schema/json/registry-entry.schema.json`. Unknown fields are refused, and `compass app dev` and `compass app check` show any problem. Nested fields are written `xp.rate`, and fields of each item in a list `xp.scoreBands[].share`.

Generated from the schema, so it always matches what Compass checks. A field's type and limits are what Compass refuses outside of; the meaning says what it does.

<!-- generated: registry-entry -->

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `slug` | string, matching `^[a-z0-9][a-z0-9-]{0,62}$` | yes | An app's id: lowercase letters, digits and dashes. Used in plans, sessions, app keys and app logins; it never changes. |
| `name` | string, 1 to 100 characters | yes | Shown on cards, and in the work log when `workLogRow.label` is absent. |
| `kind` | `first-party` or `third-party` | yes | `first-party` (follows the app contract and gets the `compass_…` launch parameters, app contract 1) or `third-party` (opens at its own address; Compass reads its screens). |
| `launchUrl` | string (uri) | yes | The page Compass opens, with the `compass_…` launch parameters added for a first-party app. |
| `nextVersionUrl` | string, up to 500 characters | no | The address of the app's unreleased next version, for test students to try inside Compass before it is released. Only a step whose learner's plan says `next`, for a student in test schools only, opens it, and only on a shell that records it (the Mac, straight after the server says yes again; an iPad opens `launchUrl`); everyone else opens `launchUrl`. An https:// address on a host name, with no user name or port other than 443, printable ASCII without a backslash, at most 500 characters, and different from `launchUrl` in its host or its path. Its host must already be one of `allowedHosts` or a subdomain of one; nothing is added to them. A session of the next version is judged by this entry's rules. |
| `adminUrl` | string (uri) | no | A first-party app's own admin pages (app contract 1.2). Present: Compass Admin lists the app under Administration, Apps, and opens this address with an adult's note after `#`, so the app signs the adult in to its admin pages without a password of its own. |
| `allowedHosts` | list of strings, at least 1 | yes | The hosts a learner may reach as a page, each with its subdomains. A link, form or pop-up to any other host is not opened, and the bar says so. Links inside an embedded frame are not checked; redirects (a sign-in hop) are followed. A host that only serves scripts, images or frames need not be listed. Saved logins are filled only on these hosts. |
| `platforms` | list of `mac` or `ipad` or `windows` or `web` | no | Platforms the app runs on; absent means all. |
| `signIn` | `none` or `password` | yes | `none` for a first-party app. `password` for an app with its own accounts: Compass fills the learner's saved login on its sign-in page. |
| `loginPaths` | list of strings | no | The address paths of the app's sign-in page, for `password`. |
| `doneWhen` | object | no | How the shell sees the app's own end screen. Absent when the app shows none. |
| `doneWhen.selector` | string | no | A CSS selector for an element that shows only on the end screen. |
| `doneWhen.urlPattern` | string | no | A regular expression over the address path of the end screen's page. |
| `doneDelaySeconds` | integer, 0 to 60 | no | The countdown on the hand-off card after the end screen shows; 5 when absent. |
| `awayAfterSeconds` | integer, 10 to 3600 | yes | No input for this long counts as away (120 is usual). |
| `masteryPercent` | integer, 0 to 100 | yes | The percent correct at which session review marks a session mastered (85 is usual). XP for a score below full is set by `xp.scoreBands`, not by this field. |
| `media` | list of `microphone` or `camera`, up to 2, no repeats | no | The microphone and camera this app may use, for an activity the student is doing (answering by voice, talking with an AI, a video call). Absent or empty means neither. The shell grants only what is listed, only to the app's own page on its allowed hosts, only while the app is the step on screen; the bar shows "Microphone on" or "Camera on" while one is in use, and both go off when the step ends. Every other request is refused and logged. |
| `showsMicrophoneOn` | boolean | no | The app itself shows, on its own page, whenever its microphone is on (a live waveform of the student's voice, for example), so the bar does not also say "Microphone on". Only for an app whose media lists microphone, or for the Tests page as devices see it, where the server sets it when every app it opens that lists microphone says so. The camera notice is unchanged, and the device's own indicator and the session record's on and off times are kept. |
| `transcript` | boolean | no | Every Send or Enter is a conversation turn (reading-discussion apps). |
| `aiContext` | string, up to 20000 characters | no | Free text for the model's prompt about how this app shows questions, answers and marks. |
| `hints` | object | no | Optional page-text hints, used only as cross-checks. |
| `hints.question` | object | no | How AppBridge tells that a new question is ready to answer, without reading it: `control` is a CSS selector for the question's answer control (its Submit), and `container` one for the block that holds one question. The newest visible control's block names the question in the session record. |
| `hints.question.control` | string, 1 to 200 characters | yes | A CSS selector for the question's answer control (its Submit). |
| `hints.question.container` | string, 1 to 200 characters | yes | A CSS selector for the block that holds one question. |
| `hints.submitClick` | string | no | A regular expression (case-insensitive) matched against the label of a clicked control that submits an answer, for an app without Enter; a match ends one question. Absent: labels starting Submit, Check, Done, Finish, Enter, Go or Send. |
| `hints.feedback` | object | no | Text the app shows when it marks an answer. |
| `hints.feedback.correct` | string | no | A regular expression over the page text that means an answer was marked right. |
| `hints.feedback.wrong` | string | no | A regular expression over the page text that means an answer was marked wrong. |
| `hints.feedback.wrongButton` | string | no | A regular expression (case-insensitive) over the label of a control that gives up on a question, such as a skip or I don't know button. It is read only on a click that ends a question, so `submitClick` must match that label too; such a press counts as a wrong mark unless the app's feedback says otherwise. |
| `hints.resultsRowPattern` | string | no | A regular expression over the page text of the app's results list, one match per finished row, with named groups `problem`, `answer` and `mark` (a ✓ is right); an entry whose pattern lacks one is refused. A cross-check on per-question results. |
| `hints.levelPattern` | string | no | A regular expression over the page text with named groups `course` and `percent`, for an app that shows the learner's course and how much of it is done but cannot send a `level` report. Each distinct match becomes a `level` report (scale `course`, source `screen`). |
| `hints.quiz` | object | no | How the page agent sees a timed activity the learner should not leave early (a quiz or an exam). Both are regular expressions: `urlPattern` is matched against the address path, `headingPattern` against the page's visible h1 to h3 headings and its title. While one matches, the shell lets a time cap wait for the activity to end and shows a reminder on Done. |
| `hints.quiz.urlPattern` | string | no | A regular expression over the address path of a timed activity. |
| `hints.quiz.headingPattern` | string | no | A regular expression over the page's visible h1 to h3 headings and its title. |
| `hints.unitPattern` | string | no | A regular expression over the page text that matches one finished unit of work in an app's own list of completed tasks (its home screen), with named groups `kind` (lesson, review, quiz…), `title`, `xp` (earned, may carry a sign), and optionally `possible` (the XP the unit was worth) and `time` (the clock time it was completed, as the app prints it). Each distinct match becomes a `unit` report (source `screen`) for the work log under the XP chart, for an app that lists its units but cannot report them. |
| `hints.unitDatePattern` | string | no | With `unitPattern`: a regular expression with a named group `date` matching the date headings between groups of tasks in the same list, so a task under an earlier day's heading is dated that day. A task before any heading, or without this pattern, is dated the day of the session that saw it. |
| `hints.taskUrlPattern` | string | no | A regular expression over a page's address path that matches the pages of one task (a lesson, review or quiz), with a named group `id` and optionally `kind`. With `taskDonePattern`, each task the learner finishes in a session becomes a `task` report (source `screen`): the focused time between its first page and the page that says it is finished (a break in between does not count), and how many answers the page text marked right and wrong (`feedback.correct` and `feedback.wrong`, each matched against a whole line). The learner record joins it to the unit of the same kind finished within two minutes, so the work log shows the unit's time and score. |
| `hints.taskDonePattern` | string | no | With `taskUrlPattern`, a regular expression over the page text of a task's page that says the task is finished (completed, or halted). |
| `hints.taskScorePattern` | string | no | With `taskUrlPattern`: a regular expression over the finished page's text with named groups `correct` and `total`, for a task that marks no answer while it runs and gives its score only at the end (a quiz: "You answered 10 of 11 questions correctly"). When it matches, its numbers are the task's score in place of the marks counted on the way. |
| `xp` | object | no | How the app's own unit becomes Compass XP. For an app that shows XP the unit is that XP and the rate converts it; for a first-party app with no XP the unit is what it completes ("section") and the rate is the flat amount per unit. A first-party app's finished part or article that carries its own `xp` earns that figure instead, with or without this rule (app contract 9, since 1.48). |
| `xp.unit` | string | yes | What the app counts: its own XP, or what it completes (for example `section`). |
| `xp.rate` | number, 0 or more | yes | Compass XP per unit. |
| `xp.scoreBands` | list of objects, 1 to 10 | no | For an app whose unit is not "xp": how much of the rate a finished completion with a score earns (a `part` report's `correct` and `wrong`, or the session's score). The completion earns the `share` of the band with the highest `fromPercent` its percent correct reaches, and nothing when it reaches none: for example full XP from 85 %, half from 70 %, none below 70 %. A completion without right or wrong answers earns the full rate. Absent: every finished completion earns the full rate, whatever its score. Like every rule it applies to sessions recorded under a registry version that has it. |
| `xp.scoreBands[].fromPercent` | integer, 0 to 100 | yes | The lowest percent correct the band covers. |
| `xp.scoreBands[].share` | number, 0 to 1 | yes | The share of the rate a completion in the band earns, 0 to 1. |
| `workLogRow` | object | no | How one app's units look in the student's work log, from a fixed set of building blocks, so a new app gets rows of its own by a registry edit and no release. Every row has the label (in the subject's colour), the title, the unit's XP in a pill, and a small line with the subject and the time it was completed; this says what else it shows and in what order. The current registry version applies to every row, old ones included. Absent: the app's name, the unit's kind and title, and time and score where the unit has them. |
| `workLogRow.label` | string, up to 60 characters | no | The name the row leads with; absent means the entry's `name`. |
| `workLogRow.kind` | string, up to 30 characters, matching `^[a-z][a-z -]*$` | no | What one row built from the app's `part` reports is called, in the singular, as in the Week screen's "3 sets" (app contract 1.1). Absent means the entry's xp `unit`. |
| `workLogRow.showKind` | boolean | no | Show the unit's kind (Lesson, Review, Quiz…) beside the label. |
| `workLogRow.title` | string, up to 120 characters | no | One fixed line for every unit of the app (an app whose units have no names of their own); absent means the unit's own title. |
| `workLogRow.stats` | list of `time` or `score`, up to 4 | no | The small chips under the title, in order. `time` is the minutes the unit took; `score` is correct of total and the percent ("10/12 · 83%"). A chip the unit has no data for is left out. |
| `opens` | list of objects, up to 200 | no | Set by Compass, never stored: only on the Tests page's entry as devices see it (an admin's write with it is refused). Each app the Tests page opens, with its own hosts and media. A page of the Tests step on one of those hosts may use what that app lists, and nothing more; the Tests page itself lists no media. |
| `opens[].allowedHosts` | list of strings | yes | That app's hosts. |
| `opens[].media` | list of `microphone` or `camera`, up to 2, no repeats | yes | The microphone and camera that app may use. |

<!-- end generated -->

See also: [XP and the work log](../guides/xp.md) for `xp` and `workLogRow`, [Voice](../guides/voice.md) for `media`, and [Connecting an existing app](../guides/existing-apps.md) for `hints`.

The app contract, section 7, describes each field's behaviour in full, including how versions apply.
