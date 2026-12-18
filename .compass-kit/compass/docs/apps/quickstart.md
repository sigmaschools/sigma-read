---
kind: tutorial
reader: developer
description: Go from an empty folder to a working Compass app, with parts and a remembered learner, in 15 minutes.
covers: appkit/template/
---

# Quickstart

In about 15 minutes you will start an app, run it the way Compass does, see exactly what Compass reads from it, and make it remember a learner from one day to the next. You need a terminal and a browser, and nothing else: no account, no key and no server.

## 1. Get the `compass` command

Release downloads come with Compass's public launch. Until then, build the command from the Compass repository. You need git and Go (the version in `go.mod`):

```sh
git clone https://github.com/sigmaschools/compass.git
cd compass
make build          # writes bin/compass inside this checkout
export PATH="$PWD/bin:$PATH"
compass app help
cd ..               # keep your app outside the Compass repository
```

## 2. Start an app

```sh
compass app init hello
```

To start from an empty repository of your own instead, run `compass app init` inside it. A `README.md` or `.gitignore` it already has is kept.

This writes a small working app into `hello/`:

| File | What it is |
| --- | --- |
| `index.html` | The app: three addition questions, then a "Finished" screen |
| `compass-app.js` | The optional helper that reads launch parameters and writes reports |
| `ui/` | The Compass design: colour tokens, shared components and the Inter typeface ([design guidelines](../design/README.md)) |
| `compass.json` | The app's registry entry: what a Compass admin adds to make the app available |
| `README.md`, `.gitignore` | For your repository |

Open `index.html` and read it. It is about 70 lines. Two things in it matter to Compass:

```js
const compass = CompassApp.launch({ appVersion: "0.1.0" });
// …after the last question:
compass.finishPart({ part: "addition", title: "Addition facts", items, seconds: (Date.now() - started) / 1000 });
```

The end screen has `id="finished"`. The registry entry's `"doneWhen": { "selector": "#finished" }` tells Compass that the app is really finished once that element shows.

## 3. Run it the way Compass does

```sh
compass app dev hello
```

Open http://localhost:4400/ and press **Launch**. Your app opens on the left. It is loaded with the launch parameters Compass would send today, and the same page-reading script the Mac and iPad apps inject.

Answer the three questions. As soon as the last answer is in, the panel shows:

- **Reports**: one `part` report, marked *meets the contract*.
- **Signals**: the end screen is showing, so Compass would offer the student the next app.

Press **Done**, the way a student would. The panel then shows what Compass would record: the XP (2 for three right; with two of three, 66.7 %, it is 0, because the template's score bands pay full XP from 85 % and half from 70 %), the finished parts, and the row the student and their guardians would see in the work log.

Now break something on purpose. In `index.html`, change `part: "addition"` to `part: ""` and launch again. The helper refuses to write the report and throws, so the browser console says why, and the app stops on the last question instead of reaching its end screen. Put it back.

The helper is optional, so the panel also checks reports written by hand. Add this just before the `compass.finishPart` line, with the count of right answers written as text instead of a number:

```js
const block = document.createElement("script");
block.type = "application/json";
block.setAttribute("data-compass-report", "");
block.textContent = JSON.stringify({ kind: "part", part: "by-hand", status: "finished", correct: "3" });
document.body.appendChild(block);
```

Launch and answer the questions. The panel lists the report with the exact problem (`at /correct: got string, want integer`), the same one Compass lists on a real session. Compass still uses what it can read from a report with a problem, so the XP line may count it; the problem is what tells you to fix it. Remove it again.

## 4. Run only the parts Compass asks for

A guide can put an app in a student's plan with a list of parts, for example `addition,subtraction`, and Compass launches the app with only the parts still owed today. `compass.parts` holds that list, or `null` outside Compass and when the plan names no parts: then the app runs its usual flow.

Replace the whole `<script>` block at the end of `index.html` with this version, which has two parts and runs the ones it is given:

```html
<script>
  const compass = CompassApp.launch({ appVersion: "0.2.0" });

  const sets = {
    addition: { title: "Addition facts", questions: [
      { prompt: "3 + 4", answer: "7" }, { prompt: "6 + 8", answer: "14" }, { prompt: "9 + 5", answer: "14" } ] },
    subtraction: { title: "Subtraction facts", questions: [
      { prompt: "9 - 4", answer: "5" }, { prompt: "12 - 5", answer: "7" }, { prompt: "15 - 8", answer: "7" } ] },
  };
  // The parts Compass asks for, in its order; null means the usual flow.
  const parts = (compass.parts ?? Object.keys(sets)).filter((p) => sets[p]);

  let part = 0, items = [], shownAt = 0, started = Date.now(), right = 0, total = 0;

  function question() { return sets[parts[part]].questions[items.length]; }

  function show() {
    const set = sets[parts[part]];
    document.getElementById("progress").textContent = `${set.title}: question ${items.length + 1} of ${set.questions.length}`;
    document.getElementById("prompt").textContent = question().prompt + " = ?";
    document.getElementById("answer").value = "";
    shownAt = Date.now();
  }

  function finishThisPart() {
    const name = parts[part];
    compass.finishPart({ part: name, title: sets[name].title, items, seconds: (Date.now() - started) / 1000 });
    right += items.filter((i) => i.correct).length;
    total += items.length;
    part += 1;
    items = [];
    started = Date.now();
  }

  document.getElementById("form").addEventListener("submit", (e) => {
    e.preventDefault();
    const q = question();
    const answer = document.getElementById("answer").value.trim();
    const correct = answer === q.answer;
    items.push({ prompt: q.prompt, answer, correct, ms: Date.now() - shownAt });
    document.getElementById("feedback").textContent = correct ? "Right" : `Not quite: ${q.prompt} = ${q.answer}`;
    if (items.length === sets[parts[part]].questions.length) finishThisPart();
    if (part < parts.length) return show();
    document.getElementById("score").textContent = `${right} of ${total} right`;
    document.getElementById("practice").classList.add("hidden");
    document.getElementById("finished").classList.remove("hidden");
  });

  if (parts.length > 0) show();
  else document.getElementById("finished").classList.remove("hidden");
</script>
```

Each part is reported with `finishPart` as soon as its last question is answered, so a student who stops halfway still gets credit for the part they finished.

In the panel, type `addition,subtraction` into **Plan step's parts** and launch again: both sets run. Type `subtraction` and launch: only subtraction runs. The details are in [Parts and finishing](guides/parts.md).

## 5. Remember the learner

Compass keeps one record per learner for your app. You save it as a string, and it comes back as `compass.state` the next time the app opens for that learner. With each save you also say when each part is next due:

```js
// Near the top of the script, after CompassApp.launch:
const record = compass.state ? JSON.parse(compass.state) : { due: {} };

// In finishThisPart(), just after compass.finishPart(…):
record.due[name] = CompassApp.addDays(compass.today, name === "addition" ? 1 : 3);
compass.saveState(JSON.stringify(record), record.due);
```

Each save replaces the last one, so the record keeps every part's due date and changes only the part just finished. A part you don't list is due as usual.

Set **Plan step's parts** to `addition,subtraction` if it isn't already.

Launch, finish, and press **Done**. The panel shows the record that was saved and its due dates. Press **Next day**, then **Launch**. Only `addition` is owed now, and `compass.state` holds your record. Press **Next day** twice more and both parts are owed again. On a day when no part is due, Compass skips the app altogether. That is how a daily practice app switches itself off for a learner who is ahead, without anyone touching a setting. More in [Remembering a learner](guides/state.md).

## 6. What next

- [How an app fits into Compass](concepts.md) explains the ideas you just used.
- [Testing your app](guides/testing.md) covers what the dev tool checks and what it cannot.
- [Publishing](guides/publishing.md): host the folder on any HTTPS static host, set `launchUrl` and `allowedHosts`, and ask a Compass admin to add the entry.
