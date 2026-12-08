-- The catch (src/lib/catch.ts): three statements about an article, one made up, stored with the article,
-- and each student's one tap on it. Collected only: a tap moves no reading level
ALTER TABLE "article_cache" ADD COLUMN IF NOT EXISTS "catch_item" jsonb;
CREATE TABLE IF NOT EXISTS "catch_results" ("id" serial PRIMARY KEY NOT NULL, "student_id" integer NOT NULL REFERENCES "students"("id") ON DELETE CASCADE, "article_id" integer NOT NULL REFERENCES "articles"("id") ON DELETE CASCADE, "cache_id" integer, "picked" integer NOT NULL, "correct" boolean NOT NULL, "article_level" integer, "measured_level" integer, "student_level" integer, "created_at" timestamp DEFAULT now() NOT NULL);
CREATE UNIQUE INDEX IF NOT EXISTS "catch_results_student_article_idx" ON "catch_results" ("student_id", "article_id");
