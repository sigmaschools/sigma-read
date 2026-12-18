---
kind: how-to
reader: developer
description: Save what your app needs to remember about a learner, and tell Compass when work is due.
---

# Remembering a learner

Compass keeps one record per learner for your app, so you need no storage of your own. (Who the student is comes separately, in the profile: see [Knowing the student](student.md).)

## Save and load

```js
const compass = CompassApp.launch();
const record = load(compass.state);              // null the first time

// …whenever the record changes, at least when a part finishes:
compass.saveState(save(record), dueDates(record));
```

- The record is a string of up to 8,000 characters, and only your app reads it. JSON works. For a large record (a few hundred items), a compact encoding of a few characters per item fits easily.
- **Treat a missing or unreadable record as a new learner.** Never fail on it. The record can be missing for many reasons: a new device, a learner moved between schools, or a record from an old version of your app. Put a format version at the front of it.
- Save after each part, not only at the end. A student may stop at any moment.
- Compass keeps the newest record. The next launch, on any device, gets it back.

## Due dates: owing only what is due

With each save, say when each part is next needed:

```js
compass.saveState(data, {
  "set-1":  CompassApp.addDays(compass.today, 1),
  "review": CompassApp.addDays(compass.today, 7),
});
```

On each day, Compass owes the learner only the parts whose due date has come. A part you don't list is due as usual. When none of the plan's parts are due, Compass skips your app that day. That is how a daily practice app switches itself off for a learner who is ahead, and back on for a check-in, without anyone changing a setting.

**Count days with `compass.today`,** not the device's clock. It is the learner's day as Compass counts it, the same day Compass compares your due dates with. In the dev tool, **Next day** moves it forward, so you can test a week of spacing in a minute.

## What to keep, and what not to

Keep what you need to teach well: which items the learner has seen, when, how they did, and when each is next due. Compass never reads inside your record and never shows it to anyone.

## Testing it

1. **Launch**, finish a part and press **Done**. The panel shows the saved record and its due dates.
2. **Next day**, then **Launch**: check `compass.state` and the parts owed.
3. **Start over** clears the record, the day and the history, so you can test a brand-new learner.
4. Test an unreadable record too. Save `"garbage"` once, and check that the next launch starts the learner fresh instead of failing.
