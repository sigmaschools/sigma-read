---
kind: how-to
reader: developer
description: Hire a robostudent, a test student played by an AI model, to play your app on staging and report back.
---

# Hiring a robostudent

A robostudent is a test student played by an AI model. It sees only the screen, and taps, types and scrolls like a student. It lives in a school that holds only robostudents, so nothing it does reaches a real student's record.

## Hire one

Open an issue in the private `roboschool` repository (ask the owner for write access) that starts with four labelled lines:

```
app: your-app
version: released
student: new, grade 5
tasks:
Go through the welcome, do one practice set, and then stop.
```

- `app` is your app's name in its entry on staging ([Publishing](publishing.md)). A Compass admin must have added the entry.
- `version` is `released`, the version students get, or `next`, your unreleased version. For `next`, a Compass admin first adds its address to your entry: one fixed `https://` address on a host your entry already allows. The report says which version ran; if the released one ran instead, the job fails.
- `student` is `new, grade N` (K to 12), or the name of a robostudent hired before, so its record and saved work carry over. Hire by name when you can: the school holds 50. To test the next day, hire it again tomorrow.
- `tasks` says what to do in plain words, in at most 2,000 characters. Say where to stop. An AI model reads it, so put no real name or secret in it.

Roboschool's README has more.

## Read the report

The report comes back as a comment on your issue, and the issue closes. It holds the robostudent's name, a picture of every step, what it typed, the session Compass recorded (how it ended, its review and its XP) and what broke.

When its tasks are done, the robostudent leaves your app as a student who stops would, so Compass ends and reviews the session. Unless your app ends the session itself, Compass records it as stopped early: that is the robostudent leaving, not a fault in your app. If it runs out of steps or time, or cannot leave, the session stays open and the report says so.

## What it cannot do

- Judge your app. The report says what happened, not whether it was good.
- Hear, speak or write with a pen.
- Stand in for a tablet or a phone: it runs Compass's desktop app in a 1280 by 800 window on a Linux machine.
- Work without limit: 150 steps and 20 minutes of play a job, one job at a time, 20 jobs a day.

For the rest, [test by hand](testing.md#on-staging).
