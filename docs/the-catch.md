# The catch: one tap after each article

*Built 8 December 2026 as a trial. It collects taps and changes no reading level.*

## Why

A reading level should move on evidence of understanding. The discussion score is not that evidence: it measures how well a student talks, it does not fall as articles get harder (in the pilot student's first 48 discussions it averaged 69 on easy and hard articles alike), and a student who dictates carelessly scores low on text they plainly understand. Asking students to rate the article themselves is out too, because some would game it. What is left is one question with a set answer that takes a tap, not a sentence.

The owner's rules behind it (8 Dec): levels are set, raised and lowered automatically; nothing judges how a student talks; no student grades themselves; an adult setting a level by hand is a fallback only.

## What the student sees

After "I'm done reading", the button's place under the article shows **Catch the made-up one**: three short statements about the article, one made up, and the student taps the made-up one. The article stays above to look back at. After the tap the made-up one is marked, a catch earns 20 points on the discussion bar (the same as one solid answer, so the discussion starts with the bar a fifth full), and "Let's talk about it" opens the usual "Did you like this article?" step and the discussion. A miss costs nothing and says "Good try. That one was true."

Under the made-up one, after the tap, one line says what it got wrong and what the article really says (for example, "The article says the controls are there so every word is understood, not to make the radio sound nice."). It shows after a catch and after a miss. Added after the pilot student missed a catch whose main fact was in the article word for word, with only its reason changed, reread the article for three minutes to prove it true, and reported it as a bug (issue #218): a careful reader has to be able to see why, not only that, a statement was made up. Catches written before 18 December 2026 (`version` 1) have no such line and show as before.

It is one tap, once per article. It is not a quiz in the discussion: the tutor and its prompts are unchanged and never mention it. Nothing tells the student the tap is recorded.

An article with no catch (the tutorial, an article with no cached source, or one whose catch could not be written) goes straight to the discussion as before. If the catch is still being written when the student finishes, the reader waits six seconds at most and then goes on without it.

## How a catch is written

`src/lib/catch.ts` holds the prompts and rules (pure, tested in `catch.test.ts`); `src/lib/catch-writer.ts` makes the calls.

1. The `writer` model reads the article and writes two true statements and one made-up one: one sentence each, 8 to 18 words, in words a seven-year-old knows, the same style and length. The made-up one gets something important wrong (a cause and effect swapped, the wrong reason, the opposite of what the article explains), never a number, date or name, and must sound as likely as the others to someone who has not read the article. The wrong part is the main thing the sentence says: a fact from the article with only the reason after it changed ("so that", "because") is not allowed, since a reader who recognises the fact takes the whole sentence as true (#218). The writer also writes `what_is_wrong`, the one line shown after the tap. No check sees it, so nothing but the writer, who has the article and knows what it changed, makes sure the line is true to the article; if a wrong line is ever reported, checking it against the article is the next step.
2. Plain rules reject a lopsided draft (a statement missing, lengths too different, two the same, one that says which is made up, or no `what_is_wrong` line, or one over 35 words) before any check is spent on it.
3. Two automatic checks, each run twice with the statements in a different order (the `standard` model):
   - a model that **read the article** must find the made-up one both times, so it is clear and the true ones are true;
   - a model that **did not read it** is asked whether a bright ten-year-old who knows nothing special about the subject could tell which one is made up, from common sense or wording alone. It may answer "could only guess". It must not point at the made-up one both times.
4. A catch that fails goes back to the writer with what was wrong, four attempts at most. After that the article has no catch.

Tried on two live articles (8 Dec): about four drafts in nine passed both checks, nearly always failing the second one, so four attempts leave roughly one article in ten without a catch. The first version of the second check asked the model to guess with everything it knows; it found the made-up statement almost every time, because it knows the subjects far better than a child does and can rule out the true ones.

The made-up statement's position is random, and is never sent to the browser before the tap.

An article whose catch fails three rounds (`CATCH_ROUNDS`, counted in `article_cache.catch_attempts`) is left without one, so it is not written again at every open. A round that ended because the model could not be reached, or a check got no answer, is not counted. A student whose copy of the article differs from the cached text (the cached article was edited after it was served) gets no catch, so no statement is about words they never read.

**When:** the morning batch writes catches for unread articles in students' feeds that have none (`writeMissingCatches`, 30 a run, after serving). Any article still without one gets it when a student opens it (`GET /api/articles/[id]/catch`), while they read. It is stored on the cached article (`article_cache.catch_item`), so every student who reads that version sees the same one.

## What is saved

`catch_results`, one row per student and article (the first tap counts; a second is ignored): what was tapped, whether it was right, the article's level, its measured level, and the student's level at that moment.

Admin shows it on a student's page under **The catch**: caught N of M, the same split by article level, and the last ten taps.

## What the trial has to show

Guessing alone catches one in three. The trial answers three questions before any rule is built on it:

1. Do students mind it, or enjoy it? (The owner tries it as the pilot student.)
2. Do catches fall as articles get harder? If a student catches as many on hard text as on easy text, the catch measures nothing either.
3. Are the catches fair? A catch most students miss on an easy article is a bad catch, not a hard article.

Useful query:

```sql
SELECT student_id, article_level, count(*) AS taps, sum(correct::int) AS caught
FROM catch_results GROUP BY 1, 2 ORDER BY 1, 2;
```

## Known effects

- A catch starts the discussion bar at 20, so a discussion after a catch can end one solid answer sooner. `comprehension_reports.in_chat_score` includes those points.
- Time between opening the article and starting the discussion (`reading_sessions.reading_completed_at - started_at`) now includes the few seconds spent on the catch. `catch_results.created_at` is when the tap happened.
- One catch is shared by every student who reads that version of the article, so classmates could pass the answer along. Keep that in mind when reading the results.
- Each article costs one writer call and four short checks, once (more if a draft is rejected).
