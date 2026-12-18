---
kind: explanation
reader: developer
description: The rules an app that listens must follow, so quiet voices and noisy rooms are treated fairly.
covers: appkit/voice/
---

# Voice: fair answers and noisy rooms

A recognizer is sometimes wrong, and a student's record should stay as close as it can to what the student did. These are the app contract's eight rules for an app that listens (section 15, numbered as there), and why.

## The rules

1. **Voice is an extra.** Every question can be typed or tapped, voice is off until the student turns it on, and on `blocked` or `unavailable` the app says so once and carries on. Never ask a student to change a setting.
2. **Show what was heard** in the answer box, and keep it in view when you mark: "30" beside a cross for 13 tells a mishearing from a mistake.
3. **Treat right and wrong heard answers the same way.** Either every answer counts as it is said (a right one at once, anything else once `heard.final`), or every answer waits in the box until the student presses Enter, saying another replaces it, and the time is when it was said. Counting as said is faster, but whatever is heard counts: with one child, mumbling and singing between answers were marked, and 13 was heard as 30. When you cannot watch students use your app, let them send the answer. Never accept a right answer at once and hold a wrong one for confirmation: in use nothing seemed to happen after a miss, the student said the right one next, and a set with deliberate mistakes scored 100%.
4. **No guessing by voice.** Until a heard answer counts, don't mark it or change the screen by whether it is right; correcting "thirty" to 13 tells the answer. Counting as said, the first number said is the answer (`values[0]`); sending, show the last (`value`).
5. **Time the student, not the recognizer:** use `heard.at`.
6. **Keep words, never sound.** Don't record the microphone or send it anywhere.
7. **Use the kit, not the browser's own speech recognition,** which the Mac app lacks and which may send the sound away.
8. **Say in reports what was spoken:** `"voice": true` on each `part` item answered aloud, and `"heard"` when it differs from the answer recorded. A student who misses more aloud than typed is probably being misheard. Compass keeps both and reads neither today.

The microphone is on only for a spoken question (section 10): call `stop()` when the spoken part ends; the kit stops when the page is hidden. Compass's bar says "Microphone on" unless your app shows a live sign and sets `showsMicrophoneOn` in its registry entry.

## Noisy rooms

- **What it does not expect, it mostly ignores.** A sentence of none of your words is dropped. Expecting a number, the kit also hears "um", "uh", "oh", "ah", "okay", "yeah" and "no" as themselves and leaves them out: "um, twelve" is 12. A word among them ends the number before it ("twenty, no, three" is `[20, 3]`); a hesitation does not ("twenty, um, three" is `[23]`). A word that sounds like a number can still become one ("wait" as eight), and a student who means nought says "zero".
- **It listens for the voice at the microphone.** After a first answer, sound much quieter than that voice is silence to the recognizer, so a television across the room is mostly not heard.
- **It says when it heard other speech:** `heard.others`, counted in `listener.room`. A student's own "um" sets it too, so a rising `room.withOthers` is a sign, not proof. Then say plainly "It's noisy here. Type your answers, or use a headset", and offer tap-to-talk if you have it. A headset makes the student much louder than the room.
- **What it cannot solve:** a voice as loud as the student's, such as a sibling at the same table. There, counting as said can record the sibling's number as the student's miss; sending lets the student see it first.

These were measured with machine voices mixed with recorded talk, and once with one child (November 2026). The numbers are in `appkit/voice/FINDINGS.md`.
