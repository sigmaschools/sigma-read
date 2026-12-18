---
kind: reference
reader: developer
description: Every function of compass-voice.js and the fields of what it heard.
covers: appkit/voice/compass-voice.js
---

# `compass-voice.js` reference

The voice kit (app contract section 15, since 1.5). One file with no dependencies of its own to install: it loads a speech recognizer and its language model from beside itself the first time a student uses voice. Include it with a `<script>` tag before your own code, from your Compass server (`https://compass.example/kit/voice/1/compass-voice.js`) or from your own host ([`compass app voice`](cli.md)). How to use it well is in the [voice guide](../guides/voice.md).

The kit needs only what every modern browser has, so it is built to work the same in the Compass shells and in a plain browser. So far it is tested in Chromium, the engine of the Mac and Windows shells, with machine voices. Nothing throws at a student: a device that cannot listen or speak says so through `onState` or a `false` result.

## `CompassVoice.listen(options)`

Starts listening for an answer the app expects and returns a listener at once. Needs `"media": ["microphone"]` in the registry entry.

| Option | Meaning |
| --- | --- |
| `expect` | Required. `"number"` for a whole number from 0 to 999,999 said in words ("fifty six", "one hundred and forty four", "a hundred and eight"; nought is "zero", and "oh" is not heard as a number), or `{ words: ["yes", "no"] }` for one of your own words or short phrases. Anything else throws when you call `listen`, which is your bug to fix, not a student's |
| `once` | `true` for tap-to-talk: listen for one answer, then turn the microphone off. Absent, the listener stays on until `stop()` and you call `next()` for each new question |
| `max` | For `"number"`: the largest answer that makes sense for this question. It lets the kit report a number while the student is still mid-breath: without it "seven" could still become "seven hundred", so the kit waits for silence |
| `maxSeconds` | For `once`: turn the microphone off after this many seconds without an answer (default 8) |
| `onHeard(heard)` | Called when an expected answer was heard. See below |
| `onState(state)` | Called when the listener's state changes. See below |
| `files` | The address of the folder that holds the recognizer's files, ending in `/`, when they are not beside `compass-voice.js` |

**`heard`**

| Field | Meaning |
| --- | --- |
| `value` | The last number (or expected word, spelled as you gave it) in what was said |
| `values` | Every one of them, in the order said. "Seven, no, eight" is `[7, 8]`, and "twenty, no, three" is `[20, 3]`: "no", "oh", "okay" and "yeah" end the number before them, while "um", "uh" and "ah" do not ("twenty, um, three" is `[23]`). Where answers count as they are said take `values[0]`, so a student cannot say several guesses and keep the right one |
| `text` | The words heard, with everything that was not an expected word removed |
| `final` | `false` while the student may still be speaking, `true` once they have stopped. A `false` report is sent only for an answer that cannot change by growing. A `true` one follows it unless you call `next()` or `stop()` first, the page is hidden or the kit speaks meanwhile; when the two differ, trust the final one |
| `at` | When it was said (when the recognizer first showed these words; for an answer of several numbers, when it showed the last of them), in `performance.now()` milliseconds. Time an answer by this, not by when `onHeard` ran: the recognizer needs a moment of silence to be sure the student has finished |
| `others` | `true` when the recognizer heard, with the answer, speech that was none of the expected words: someone else talking, a television, or, when a number is expected, the student's own "um", "okay" or "no" (the kit listens for a few such words so that they are not taken for numbers, and leaves them out of `text` and `values`). Not set when the only other sound was an expected word, such as someone else saying a number, or by the "a" of "a hundred". See [Noisy rooms](../guides/voice-fair.md#noisy-rooms) |

Speech that holds none of the expected words calls nothing.

**States**

| State | Meaning | What to show |
| --- | --- | --- |
| `preparing` | The recognizer is loading: a second or two, longer the first time on a device (about 45 MB to fetch) | "Getting ready to listen" |
| `listening` | The microphone is on and the kit is listening | That the microphone is on |
| `paused` | The page is hidden. The microphone is off and comes back with the page | Nothing |
| `off` | Stopped, by `stop()`, or by `once` after an answer or `maxSeconds` | The button to talk again |
| `blocked` | The student or the device refused the microphone, or the registry entry does not list it | That typing works; never a prompt to change settings |
| `unavailable` | This device or connection cannot run the recognizer, or its files could not be fetched | The same |

**The listener**

| Member | Meaning |
| --- | --- |
| `next({ max }?)` | A new question is on screen: forget anything said before it. Call it when the question appears, not when the last one was answered |
| `stop()` | Turns the microphone off for good. Call it when the spoken part of the activity ends |
| `state` | The current state |
| `level` | How loud the microphone's sound is now, a number from 0 to 1, for drawing a sign that the app is listening. Read it whenever you draw; it is measured when you read it, over the last 1,024 samples: about 20 ms at a microphone's usual rates, and two or three times that with a headset that samples more slowly. 0 in every state but `listening`, while the kit speaks, and when the device has interrupted the sound. The scale follows the ear: 0 is a quiet room (−55 dB of full scale or less), 1 a strong voice close to the microphone (−20 dB or more), and each halving of the sound's strength lowers it by about 0.17. It is every sound at the microphone, before the kit decides what could be the student. Added 13 Nov 2026; on a copy of the kit from before then it is `undefined` |
| `room` | `{ answers, withOthers, others }`: how many answers were heard, how many of them with other speech around them, and how many times other speech was heard with no answer in it. Read it to decide whether to suggest typing, tap-to-talk or a headset |

**What reaches the recognizer**

The recognizer has no sense of loudness: left alone it hears a television across the room as clearly as the student. So the kit passes on only sound that could be the student, and the rest reaches the recognizer as silence.

- **The student's own voice.** Each time an answer is heard the kit notes how strong the voice that gave it was, never more than twice the note before, so one shout or cough cannot raise it far. After that, sound less than a fifth as strong is not passed on. Every listener on the page shares the note, so tap-to-talk remembers the answer before, and it fades by half every twenty seconds without an answer.
- **The room,** for a listener that stays on. Sound must be twice as strong as the room has been at its louder moments in the last few seconds. A sound that goes on for more than five seconds (a television that comes on) becomes part of the room, so an answer has to be said in under five seconds. Once the student's voice is known the room never asks for more than seven tenths of it, so their own talk cannot shut them out. Before that, a student who is already speaking as the microphone comes on is taken for the room and cut short, and is heard again about two seconds after they pause.

The kit asks the browser for echo cancellation and noise suppression, and for no automatic gain, which would turn a quiet room up while the student is silent. A student who answers much more quietly than before may have to say it again or type, and so may a student whose first answer came with a knock on the microphone, for up to half a minute; see [Noisy rooms](../guides/voice-fair.md#noisy-rooms) for what this does and does not solve.

## `CompassVoice.say(text, { lang?, rate? })`

Speaks `text` with the device's own voice and returns a promise: `true` when it was spoken to the end, `false` when the device has no voice, the text is empty or the speech was cut short. `lang` is a language tag (default `"en-US"`) and `rate` a speed (1 is normal). Listeners on the page ignore the microphone while the kit speaks and for a moment after, so the device is not heard as the student. A device that never reports the end of what it said is given a generous time for the text, after which the speech is cut off, the promise resolves `false` and listening resumes. A browser speaks only after the student has tapped something on the page.

## `CompassVoice.stopSaying()`

Cuts short whatever is being spoken.

## `CompassVoice.prepare({ files }?)`

Fetches and loads the recognizer without touching the microphone, and returns a promise: `true` when it is ready, `false` when this device or connection cannot do it. Call it when a student turns voice on, so the first spoken answer does not wait. `files` is the same option as in `listen`; the page loads the recognizer once, from whichever address was given first.

## `CompassVoice.supported()`

Returns `{ listen, say }`: whether this device has what each needs. `listen: true` is not a promise that the microphone will be granted.

## `CompassVoice.numbersFromWords(text)`

The whole numbers in a run of number words, in order: `"one hundred and forty four"` is `[144]`, `"twelve fourteen"` is `[12, 14]`. Digits said one at a time stay separate (`"one two"` is `[1, 2]`), and a second "hundred" or "thousand" starts a new number (`"one hundred two hundred"` is `[100, 200]`, `"ten thousand twenty thousand"` is `[10000, 20000]`). The kit uses it for `expect: "number"`; it is here for your tests. It reads more than the listener hears: `"oh"` is `[0]` and `"a hundred"` is `[100]` here, while the listener is never given "oh" or "a" as words to hear, and it does not know the words the listener leaves out: the listener reads each stretch between them on its own (see the kit's findings, "A recording of a child").

## What it does not do yet

- **Sentences the student makes up, and conversation.** The kit hears only what you expect. Free speech and talking back and forth with a tutor are designed and will come with the first app that needs them.
- **Languages other than English.** The model is US English.
- **Words the model does not know.** A word list is limited to ordinary English words, written in letters (a list with `"7"` or `"+"` in it throws). A name or a made-up word is never heard, without an error: try each word of your list out loud before you ship it.
- **Decimals, fractions and negative numbers.**
