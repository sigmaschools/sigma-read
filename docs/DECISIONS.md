# Decision log

Choices the founder could veto: what a student or an adult sees or is told, what the app keeps or shares, a cost, or a departure from a learning principle (`.compass-kit/RULES.md` section 6). How something was built is not a decision for this log; the code and `git log` say it.

Add new entries at the end. Never edit or remove an earlier entry; a decision that changes gets a new entry naming the one it replaces. Each entry follows this shape:

```
## YYYY-MM-DD: <the decision in a few words>

- **Founder decided:** what the founder or owner said, with where (an issue link), or "nothing yet".
- **Agent inferred:** what the agent read from the rules and docs, and where.
- **Agent default (vetoable):** the choice the agent made itself; it stands unless the founder objects.
- **Why:** the reason, in its own words.
- **Rejected:** what else was considered, and why not.
- **Where:** the issue and pull request.
```

## Entries

## 2026-12-18: The catch says what was made up, and the made-up part is the main claim

- **Founder decided:** "Fix this issue" for #218, which asks (1) to say what was made up when a student misses, and (2) to consider whether "true fact, wrong reason" statements are fair at this age.
- **Agent inferred:** the catch is a trial whose third question is "Are the catches fair?" (`docs/the-catch.md`); feedback that names only the answer, not the reason, teaches nothing (`.compass-kit/RULES.md` section 5, feedback).
- **Agent default (vetoable):** after the tap, one line under the made-up statement says what it got wrong and what the article says, after a catch as well as after a miss (a student who caught it by a guess learns too). The writer may no longer keep a fact from the article and change only its reason; the wrong part must be the main claim of the sentence. Catches already written are left as they are, without the line.
- **Why:** the pilot student read carefully, recognised the fact, missed, and spent three minutes proving the app wrong. A catch should reward understanding, and a miss should show what to look for next time.
- **Rejected:** dropping wrong-reason statements altogether (why something happens is often what an article is about; the problem was a true fact carrying the wrong reason); showing the line only after a miss (a lucky catch learns nothing); rewriting existing catches (most have been tapped already, and new articles arrive every morning).
- **Where:** issue #218.
