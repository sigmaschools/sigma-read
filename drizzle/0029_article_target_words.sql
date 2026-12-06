-- Words a reader works out from the text at Levels 3 to 6 (src/lib/batch/target-words.ts), as a JSON list; null below Level 3 and on older articles
ALTER TABLE "article_cache" ADD COLUMN IF NOT EXISTS "target_words" jsonb;
