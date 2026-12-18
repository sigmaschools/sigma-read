# SigmaRead — Deployment

## Live URL
**https://sigma-reader.vercel.app**

## Test Accounts

There are no passwords: nobody signs in to SigmaRead directly. A student opens it from Compass, which signs them in with a signed note (the account is linked by its Compass id), and an admin opens the admin pages from the Apps tab of Compass Admin. To look at a test student's pages, an admin uses "view as student" on the Students page.

| Role | Username/Email | Notes |
|------|---------------|-------|
| Student | emma | L3 reader, active test data |
| Student | sofia | L2 reader |
| Student | marcus | L1 reader |
| Student | jayden | L2 reader |
| Student | aisha | L2 reader |
| Student | liam | L1 reader |
| Student | zara | L3 reader |
| Student | diego | L2 reader |
| Student | teststudent | Generic test account |

Real learners' accounts are not listed here.

## Stack
- **Frontend:** Next.js 16 (App Router), TypeScript, Tailwind CSS
- **Backend:** Next.js API Routes (serverless on Vercel)
- **Database:** Neon Postgres — project `sigma-reader`, org `org-gentle-bread-62220621`
- **AI:** Anthropic Claude, one model per job in `src/lib/models.ts`: Sonnet 5.5 (tutor conversation, report, standard jobs), Opus 5.5 (article writing), Haiku 5.5 (light helpers). See `docs/ai-models.md`
- **Hosting:** Vercel — team `sigmascore` (Pro plan, 60s function timeouts)

## Environment Variables (Vercel)
- `DATABASE_URL` — Neon Postgres connection string
- `ANTHROPIC_API_KEY` — Anthropic API key
- `JWT_SECRET` — JWT signing secret
- `COMPASS_URL`, `COMPASS_INTERESTS_KEY` — optional: Compass server and the app key for its interests API (scopes read, write, controls, import). Server-side only; without them the app uses its own interest graph

## Repo
https://github.com/sigmaschools/sigma-read (main branch; the Vercel project is still named `sigma-reader`)

Git commits are authored with the founder's email, the one on the Vercel team: Vercel deploys only commits a team member authored. Ask the founder if you do not have it.

## Key API Routes
| Route | Purpose |
|-------|---------|
| `/api/auth/compass`, `/api/auth/compass-admin` | Sign-in from Compass's signed note (student, admin); there is no password login |
| `/api/articles` | List student's articles |
| `/api/articles/serve-cached` | Serve pre-cached articles to student |
| `/api/articles/[id]` | Get/update article (PATCH for liked, read) |
| `/api/articles/[id]/define` | Word definition lookup |
| `/api/conversations` | Create new conversation |
| `/api/conversations/[id]/chat` | Conversation turns |
| `/api/conversations/[id]/self-assess` | Student self-assessment |
| `/api/reports` | Comprehension reports |

## Reset Pattern
To fully reset a test student:
```sql
-- Delete in order (FK constraints)
DELETE FROM comprehension_reports WHERE conversation_id IN (SELECT c.id FROM conversations c JOIN reading_sessions rs ON c.reading_session_id = rs.id WHERE rs.student_id = ?);
DELETE FROM conversations WHERE reading_session_id IN (SELECT id FROM reading_sessions WHERE student_id = ?);
DELETE FROM reading_sessions WHERE student_id = ?;
DELETE FROM articles WHERE student_id = ?;
UPDATE students SET onboarding_complete = false, reading_level = NULL, interest_profile = NULL WHERE id = ?;
```
