---
kind: front
reader: developer
description: Make a learning app for Compass, or connect one you already have.
---

# Building apps for Compass

A Compass app is an ordinary web page. Compass opens it for a student with a few launch parameters, reads the small JSON reports it writes into its own page, and does everything else: recording, review, XP, and the reports adults see. Your app needs no server, accounts or SDK.

**Start:** the [quickstart](quickstart.md) takes an empty folder to a working app in 15 minutes. Then read [how an app fits into Compass](concepts.md), and see [three experiments that show the contract](examples.md).

**Have an app you can't change?** [Connect it](guides/existing-apps.md) with a registry entry alone.

## Guides

- [Parts and finishing](guides/parts.md): run the parts you're given, report each once
- [Remembering a learner](guides/state.md): a saved record and due dates
- [Knowing the student](guides/student.md): level, scores, interests, signing in
- [Skills from the knowledge graph](guides/skills.md): what to teach, in what order
- [Voice](guides/voice.md) and [Ink](guides/ink.md): answers spoken or written, [fairly](guides/voice-fair.md) and [read back](guides/ink-reading.md)
- [Design](../design/README.md): look like Compass
- [XP and the work log](guides/xp.md)
- [Testing](guides/testing.md), with [a robostudent](guides/robostudents.md), and [Publishing](guides/publishing.md)

## Reference

- [The app contract](../../APP-CONTRACT.md): the rules, with must, should and may
- [Reports](reference/reports.md), [the registry entry](reference/registry-entry.md), [the student profile](reference/profile.md) and [the app API](reference/api.md), generated from the code
- [`compass app`](reference/cli.md), [`compass-app.js`](reference/helper.md), [`compass-voice.js`](reference/voice.md), [`compass-ink.js`](reference/ink.md), [reading level](reference/reading-level.md)

Coding agents: [llms.txt](llms.txt) lists every page as plain Markdown.
