-- How many rounds of writing a catch for this article have failed (src/lib/catch.ts CATCH_ROUNDS): after a few it is left without one
ALTER TABLE "article_cache" ADD COLUMN IF NOT EXISTS "catch_attempts" integer DEFAULT 0 NOT NULL;
