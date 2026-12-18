---
kind: how-to
reader: developer
description: Listen for a spoken number or word on the device, and speak aloud, with compass-voice.js.
covers: appkit/voice/
---

# Voice

A student can answer out loud, and your app can speak to them, with one file: `compass-voice.js`. You say what you expect to hear (a number, or one of your words) and the kit handles the microphone, the recognizer and every way they fail. Listening runs on the device; no sound leaves it and none is kept. It is tested in Chromium with machine voices, so watch a child use it before you rely on it. Before you ship, read [Fair answers and noisy rooms](voice-fair.md): the rules there are the contract's.

## Add it

1. In your registry entry, ask for the microphone: `"media": ["microphone"]`. Without it the kit reports `blocked`.
2. Include the kit before your script, from the Compass server that launched you (the `iss` of the [student's profile](student.md), checked against your own list of servers):

   ```html
   <script src="https://compass.example/kit/voice/1/compass-voice.js"></script>
   ```

   If it fails to load, `window.CompassVoice` is missing: carry on with typing.
3. Listen while a question that can be answered aloud is on screen:

   ```js
   const ear = CompassVoice.listen({
     expect: "number",
     max: 144,
     onState(state) { showMicrophone(state); },
     onHeard(heard) { answerBox.value = heard.value; },  // the student sends it with Enter
   });
   function showQuestion(q) { ear.next({ max: q.max }); }
   function finish() { ear.stop(); }
   ```

4. Call `CompassVoice.prepare()` when the student turns voice on. The first use on a device fetches about 45 MB; after that it is ready in a second or two.

Add `once: true` for tap-to-talk (one answer per tap), which suits noisy rooms and slow questions.

## Show that you are listening

While the state is `listening`, draw something that moves with `ear.level` (0 quiet to 1 loud), read each frame. Don't open a second microphone to measure loudness.

## Speak

```js
const spoke = await CompassVoice.say("Spell the word: because.");
```

It uses the device's voice and works only after the student taps the page, so open on a Start button. While it speaks, listeners ignore the microphone. On `false`, show the text.

## Host it yourself

`compass app voice public/voice` fetches the kit and its model, checked against pinned checksums. Run it in your build rather than committing the files, and credit their Apache-2.0 licence.

## Test it

- Answer aloud in `compass app dev`, in a quiet room and with a radio on.
- In browser tests, launch Chromium with `--use-fake-device-for-media-stream`, `--use-fake-ui-for-media-stream` and `--use-file-for-fake-audio-capture=answers.wav`, as the kit's own tests in `appkit/voice/e2e` do.
- Test your handling of `heard` with made-up reports; `CompassVoice.numbersFromWords` runs without a browser.

Every function and field: [`compass-voice.js` reference](../reference/voice.md).
