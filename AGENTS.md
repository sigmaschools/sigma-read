# Working on this repository (all AI agents)

Before any work, open and read [.compass-kit/RULES.md](.compass-kit/RULES.md) in full. Your tool may not load it for you. It holds the rules shared by every first-party Compass repository; this file holds what is particular to this one.

Five rules from it hold whatever the task says:

- Test only as a test learner. Never sign in as a real student. Never change a real student's data unless the founder asks you for that change in a message of the founder's own, and never do a student's work or change what a student earned.
- No release between 15:00 and 17:00 UTC on a weekday unless the founder says "do it now". A merge that deploys by itself is a release.
- No file names a real person, a competitor or internal research. Use roles.
- No password, key or token goes into any file, log or message.
- Ask the founder first for anything hard to undo.

## What this is and who uses it

Sigma Read is reading practice for students in kindergarten to grade 8. A student reads a nonfiction article matched to their interests and reading level, then talks it over with a tutor that judges how well they understood it. It runs inside Compass, on a phone, a tablet or a computer; nobody signs in to it directly. A pilot student uses it on school days, so what is on `main` is what a real student sees.

## How to run and test it

The commands, the environment variables by name, and the layout of the code are in [CLAUDE.md](CLAUDE.md) and [PATTERNS.md](PATTERNS.md); they apply to every agent, whatever tool it runs in. In short: `npm test` and `npm run build` before every pull request, and `npm run eval` before and after any change to the tutor's or the report's prompts.

The test students to play it as are listed by username in [DEPLOYMENT.md](DEPLOYMENT.md). They have no passwords: a student opens the app from Compass.

Before pushing, run the first-party checks with the names list from a read-only checkout of the Compass repository:

```bash
COMPASS_FORBIDDEN_TERMS_FILE=<compass checkout>/internal/forbidden-terms.txt bash .compass-kit/run-checks.sh
```

## Read before changing things

The table of documents in [CLAUDE.md](CLAUDE.md), under "What to Be Careful With" and "Docs", says what to read before changing the tutor's prompts, the reading levels, a new student's first steps, or the content filters.

## How it is released

Vercel hosts it. A merge to `main` deploys by itself within minutes, so a merge is a release and waits until school hours are over (above). Database changes in `drizzle/` are applied automatically before the build; [CLAUDE.md](CLAUDE.md) says how to write them so the old code keeps working while the new one builds.

## Exceptions to the common rules

- **Sign your own work** (`.compass-kit/RULES.md` section 3). The host that deploys this app accepts only a team member's email as the author of a commit. Author commits with the email [CLAUDE.md](CLAUDE.md) gives under "Git & Deployment", and keep your own `Signed-off-by:` line on every commit. Allowed by the repository's standing rule, which predates the kit.
