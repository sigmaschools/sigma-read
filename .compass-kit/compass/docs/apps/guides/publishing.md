---
kind: how-to
reader: developer
description: Host your app, add its registry entry and ship updates without breaking a student's day.
---

# Publishing

An app reaches students in four steps. None of them needs a release of Compass.

1. **Host the folder.** Any static host that serves HTTPS works (GitHub Pages, for example). There is nothing to run on a server.
2. **Fill in the entry.** In `compass.json`, set `launchUrl` to the page Compass should open and `allowedHosts` to your host. Write an `aiContext`: a few sentences on how your app shows questions, answers, marks and its end screen, so Compass's review can read a recording well.
3. **Ask a Compass admin to add the entry.** Send them `compass.json`. Each change you send later becomes a new version, and it applies only to sessions after it.
4. **A guide adds the app to a student's plan,** as a step in a subject, optionally with `parts` and as a once-a-day step. Running Compass apps pick up the new entry and plan on their own. No one reloads anything.

## Updating your app

Deploy a new version of your page whenever you like. Compass opens whatever your host serves at the next launch. Keep it working for a student partway through:

- Read records saved by your previous version, or start the learner fresh. Never fail on an old record.
- Keep part names stable.
- Raise `appVersion` (pass it to `CompassApp.launch({ appVersion })`). Compass shows it on each session, so a result can always be traced to the build that produced it.
- Never show "update available" or ask anyone to reload.

## Before you ask for review

- [ ] The [testing checklist](testing.md) passes.
- [ ] The app opens no other window or tab for its main activity.
- [ ] The app asks for no sign-in and shows no password field.
- [ ] Everything the student needs is inside the page. Compass's X is the only control outside it.
