export const dynamic = "force-dynamic";
// A catch missing from the cache is written here, as the student opens the article (four attempts at most)
export const maxDuration = 300;
import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { db, schema } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { and, eq, isNull, sql } from "drizzle-orm";
import { tracked } from "@/lib/ai-usage";
import { CATCH_POINTS, CATCH_ROUNDS, isCatchItem, pickedIndex, type CatchItem } from "@/lib/catch";
import { writeCatch } from "@/lib/catch-writer";

const anthropic = new Anthropic();

/** The student's article and the catch stored with its cached source, written now if it has none */
async function load(articleId: number, studentId: number, write: boolean) {
  if (!Number.isInteger(articleId)) return null;
  const [article] = await db.select({
    id: schema.articles.id, category: schema.articles.category, readingLevel: schema.articles.readingLevel,
    sourceCacheId: schema.articles.sourceCacheId, bodyText: schema.articles.bodyText,
  }).from(schema.articles)
    .where(and(eq(schema.articles.id, articleId), eq(schema.articles.studentId, studentId)))
    .limit(1);
  if (!article) return null;
  // The tutorial has no catch, and neither has an article that came from no cached source
  if (article.category === "tutorial" || !article.sourceCacheId) return { article, cache: null, item: null };

  const [cache] = await db.select({
    id: schema.articleCache.id, title: schema.articleCache.title, bodyText: schema.articleCache.bodyText,
    measuredLevel: schema.articleCache.measuredLevel, catchItem: schema.articleCache.catchItem, catchAttempts: schema.articleCache.catchAttempts,
  }).from(schema.articleCache).where(eq(schema.articleCache.id, article.sourceCacheId)).limit(1);
  if (!cache) return { article, cache: null, item: null };
  // The catch is about the cached text. A student's copy that differs from it (the cached article
  // was edited after it was served) gets none, so no statement is about words they never read
  if (article.bodyText !== cache.bodyText) return { article, cache, item: null };
  if (isCatchItem(cache.catchItem)) return { article, cache, item: cache.catchItem };
  if (!write || cache.catchAttempts >= CATCH_ROUNDS) return { article, cache, item: null };

  const { item: written, unavailable } = await writeCatch(
    { write: tracked(anthropic, "catch_write", studentId), check: tracked(anthropic, "catch_check", studentId) },
    cache.title, cache.bodyText,
  );
  if (!written) {
    // A failed round is counted, so an article whose catch keeps failing is not written again at
    // every open. An outage is not the article's failure and is not counted
    if (!unavailable) await db.update(schema.articleCache).set({ catchAttempts: sql`${schema.articleCache.catchAttempts} + 1` }).where(eq(schema.articleCache.id, cache.id));
    return { article, cache, item: null };
  }
  // Another request may have stored one meanwhile: the first stored catch is the one every student sees
  await db.update(schema.articleCache).set({ catchItem: written })
    .where(and(eq(schema.articleCache.id, cache.id), isNull(schema.articleCache.catchItem)));
  const [now] = await db.select({ catchItem: schema.articleCache.catchItem }).from(schema.articleCache).where(eq(schema.articleCache.id, cache.id)).limit(1);
  return { article, cache, item: isCatchItem(now?.catchItem) ? now.catchItem : written };
}

async function resultFor(articleId: number, studentId: number) {
  const [row] = await db.select({ picked: schema.catchResults.picked, correct: schema.catchResults.correct })
    .from(schema.catchResults)
    .where(and(eq(schema.catchResults.articleId, articleId), eq(schema.catchResults.studentId, studentId)))
    .limit(1);
  return row ?? null;
}

/** What the student may see after tapping: their pick, whether it was right, which one was made up, and what it got wrong */
const answered = (item: CatchItem, result: { picked: number; correct: boolean }) =>
  ({ picked: result.picked, correct: result.correct, fake: item.fake, reveal: item.reveal || null, points: result.correct ? CATCH_POINTS : 0 });

/**
 * The article's catch: its three statements, and the student's result if they already tapped.
 * The made-up one's position is never sent before a tap. `catch: null` means the article has
 * none, and the reader goes on to the discussion as before.
 */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || session.role !== "student") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const articleId = parseInt(id);

  let loaded: Awaited<ReturnType<typeof load>>;
  try {
    loaded = await load(articleId, session.userId, true);
  } catch (e) {
    // The catch must never stand between a student and the discussion
    console.error("Catch load failed:", e);
    return NextResponse.json({ catch: null });
  }
  if (!loaded) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!loaded.item) return NextResponse.json({ catch: null });
  const result = await resultFor(articleId, session.userId);
  return NextResponse.json({ catch: { statements: loaded.item.statements }, answered: result ? answered(loaded.item, result) : null });
}

/** The student's tap. Only the first counts: a second tap gets the first one's result back */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || session.role !== "student") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const articleId = parseInt(id);
  const body = await req.json().catch(() => null);
  const picked = pickedIndex(body?.picked);
  if (picked === null) return NextResponse.json({ error: "Invalid" }, { status: 400 });

  const loaded = await load(articleId, session.userId, false);
  if (!loaded) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!loaded.item) return NextResponse.json({ error: "No catch" }, { status: 404 });

  const [student] = await db.select({ readingLevel: schema.students.readingLevel }).from(schema.students).where(eq(schema.students.id, session.userId)).limit(1);
  await db.insert(schema.catchResults).values({
    studentId: session.userId,
    articleId,
    cacheId: loaded.cache?.id ?? null,
    picked,
    correct: picked === loaded.item.fake,
    articleLevel: loaded.article.readingLevel,
    measuredLevel: loaded.cache?.measuredLevel ?? null,
    studentLevel: student?.readingLevel ?? null,
  }).onConflictDoNothing();

  const result = await resultFor(articleId, session.userId);
  if (!result) return NextResponse.json({ error: "Not saved" }, { status: 500 });
  return NextResponse.json({ answered: answered(loaded.item, result) });
}
