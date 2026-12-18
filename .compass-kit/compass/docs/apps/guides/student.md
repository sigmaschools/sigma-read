---
kind: how-to
reader: developer
description: Read who the student is (grade, levels, placements, interests, recent work) and use it to start them at the right level.
covers: server/profile/profile.go
---

# Knowing the student

When Compass opens a first-party app, it tells the app who the student is: name and grade, level in each subject, outside test scores, where Compass placed them, their strongest interests and their last two weeks of work. Use it to start the student at the right level and write about what they care about. You need no server, key or account to read it. Every field: [the student profile](../reference/profile.md).

## Read it in the page

```js
const compass = CompassApp.launch();
const student = compass.profile;   // null outside Compass, or when there is none

if (student) {
  greet(student.name);
  const start = student.placements.find((p) => p.subject === "math")?.grade;
  const topics = student.interests.map((i) => i.label);   // strongest first
}
```

Always handle `null` (a page opened in a plain browser, an expired note): your app still works, just without personalizing. For what your app tracks itself, such as which questions are due, keep using `compass.state`. When the profile has a `goal`, stop offering work at it and show your end screen.

## Check it on your server

The page may trust the profile, because only Compass opens your app with one. A server must not: anyone can put text after a `#`. Send your server `compass.profileToken`, the signed note, and check it: an Ed25519 JSON Web Token (`alg: EdDSA`) whose signature matches the keys at `<compass>/.well-known/jwks.json`, whose `aud` is your app's slug, whose `iss` is your Compass server, and whose `exp` has not passed. In Node, with [`jose`](https://github.com/panva/jose):

```js
import { createRemoteJWKSet, jwtVerify } from "jose";

const COMPASS = "https://compass.example";
const keys = createRemoteJWKSet(new URL(`${COMPASS}/.well-known/jwks.json`));

export async function studentFrom(token) {
  const { payload } = await jwtVerify(token, keys, { issuer: COMPASS, audience: "your-app-slug" });
  return payload.student;
}
```

`createRemoteJWKSet` fetches the keys again when a note names a new one, so a key change needs nothing from you.

## Sign the student in

`sub`, the same as `student.id`, never changes for a student. Key your accounts by it: find or create the account when a checked note arrives. Nobody types a password or copies an id.

## Try it with the dev tool

`compass app dev` hands your app a made-up student with every field filled, signed with its own key. To test your server's check in development, use `http://localhost:<port>/__compass/jwks.json` and the issuer `compass-app-dev`.

## Using it well

Use the profile only to teach the student: never pass it on, never for advertising. Don't show a student numbers about themselves (a percentile) that your app isn't built to explain.
