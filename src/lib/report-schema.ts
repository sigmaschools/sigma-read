/**
 * JSON schemas for structured outputs (output_config.format) on conversation turns and
 * comprehension reports, plus the pure helpers that go with them.
 */

/** Bump when comprehension-report/base.md changes, so reports can be compared by prompt version. */
export const REPORT_PROMPT_VERSION = "report-v3";

export const SKILLS = ["main_idea", "key_details", "inference", "vocabulary", "text_structure", "author_purpose", "text_evidence", "connection"] as const;
export type Skill = (typeof SKILLS)[number];

/**
 * Each skill's id in the reading skill names Compass and the reading test practice app share
 * (Compass app contract 1.20, agreed on compass-lab #403), grouped by area as standardized
 * reading reports group them. Compass counts ratings sent under these ids on its Mastery page.
 * `connection` is this app's own engagement signal and has none.
 */
export const SHARED_SKILL_IDS: Record<Skill, string | null> = {
  main_idea: "reading.informational-key-ideas.main-idea",
  key_details: "reading.informational-key-ideas.key-details",
  inference: "reading.informational-key-ideas.inference",
  vocabulary: "reading.vocabulary.context-clues",
  text_structure: "reading.informational-craft.text-structure",
  author_purpose: "reading.informational-craft.author-purpose",
  text_evidence: "reading.informational-craft.evidence",
  connection: null,
};

/**
 * The skill of Compass's reading skill graph each rated skill shows, by the article's level. Compass
 * counts the rating on the student's skill graph (contract 1.40): mastered once shown on two
 * different days. Keyed by the article's level, not the student's grade, on purpose: the skill is
 * shown on text of that difficulty, whoever reads it.
 * The grade is the lowest whose Common Core text measure holds the level's Lexile measure
 * (CCSS_TEXT_MEASURES below), so a rating never credits a grade the text may be below:
 * - Level 2 (600L) is grade 2's (420L to 650L; also inside grade 3's 520L to 820L). Grade 2's skills
 *   also ask what the ratings ask: naming time order or cause and effect, and why the author wrote.
 * - Level 3 (750L) is grade 3's (520L to 820L; also just inside grade 4's 740L to 940L, and below
 *   grade 5's 830L). It named grade 5's from 3 Dec to 4 Dec 2026. Grade 3's structure skill is
 *   "how sentences and paragraphs connect: compare, cause, sequence", the rating's own examples.
 * - Level 4 (900L) is grade 4's (740L to 940L; grade 3 stops at 820L). Grade 4's skills are
 *   "describe how a nonfiction text is organized" and "explain why an author wrote a text and its
 *   message", what the ratings ask.
 * - Level 5 (1050L) is grade 6's (925L to 1070L; grade 5 stops at 1010L). Only author_purpose
 *   names a skill (grade 6's "author's point of view or purpose and how it shows"): grade 6's
 *   structure skill is how one part fits the whole, and the rating asks how the whole is organized.
 * - Level 1 (450L) names none: the source gives no grade 1 measure, so the text may be below grade 2
 *   (whose range holds 450L), and its report prompt says not to expect cause and effect or
 *   connections between ideas (level-expectations-1.md).
 * - Level 6 (1200L) names none: it is above grade 8's 1185L, the source's last grade.
 * LEVELS_NAMING_NONE holds each left-out level and rating, and the test checks every level 1 to 6
 * against this rule.
 */
export const GRAPH_SKILL_IDS_AT_LEVEL: Record<number, Partial<Record<Skill, string>>> = {
  // Only where the rating asks what the graph skill asks (comprehension-report base.md). Left out:
  // main_idea ("mostly about" is the topic, not a summary), key_details (recalling a fact, where the
  // graph skill locates and quotes the sentence), inference (the graph skill also quotes the support), text_evidence (backs up the student's own view, not the author's points),
  // vocabulary (a lookup counts, which is not context clues).
  2: {
    text_structure: "reading.informational-craft.order-and-cause-effect-patterns",
    author_purpose: "reading.informational-craft.main-purpose-of-a-text",
  },
  3: {
    text_structure: "reading.informational-craft.connections-between-sentences-and-paragraphs",
    author_purpose: "reading.informational-craft.purpose-and-message-grade-3",
  },
  4: {
    text_structure: "reading.informational-craft.describe-the-overall-structure",
    author_purpose: "reading.informational-craft.purpose-and-message",
  },
  5: {
    author_purpose: "reading.informational-craft.author-point-of-view-and-purpose",
  },
};

/** The levels and ratings above that name no graph skill on purpose (the reasons are above). */
export const LEVELS_NAMING_NONE: Record<number, Skill[]> = {
  1: ["text_structure", "author_purpose"],
  5: ["text_structure"],
  6: ["text_structure", "author_purpose"],
};

/**
 * The Common Core text measures in Lexile by grade: "Lexile Measures and Grade Levels" (MetaMetrics),
 * Table 1, row "2012 CCSS Text Measures", citing CCSS for ELA Appendix A (NGA and CCSSO, 2012),
 * https://lexile.com/wp-content/uploads/2017/08/T1.4.FAQ_LM-and-Grade-Levels.pdf, read 4 Dec 2026.
 */
export const CCSS_TEXT_MEASURES: Record<number, [number, number]> = {
  2: [420, 650], 3: [520, 820], 4: [740, 940], 5: [830, 1010], 6: [925, 1070], 7: [970, 1120], 8: [1010, 1185],
};

/**
 * The grade of each graph skill named above, for the test that the table follows CCSS_TEXT_MEASURES.
 * Copied from Compass's graph (compass-lab main, compass/knowledgegraph/data/subjects/reading/strands/
 * informational-craft.json, 4 Dec 2026); Compass's own test pins these ids to these grades.
 */
export const GRAPH_SKILL_GRADE: Record<string, number> = {
  "reading.informational-craft.order-and-cause-effect-patterns": 2,
  "reading.informational-craft.main-purpose-of-a-text": 2,
  "reading.informational-craft.connections-between-sentences-and-paragraphs": 3,
  "reading.informational-craft.purpose-and-message-grade-3": 3,
  "reading.informational-craft.describe-the-overall-structure": 4,
  "reading.informational-craft.purpose-and-message": 4,
  "reading.informational-craft.author-point-of-view-and-purpose": 6,
};

export const SKILL_RATINGS = ["shown", "partly", "not_shown", "not_tested"] as const;
export type SkillRating = (typeof SKILL_RATINGS)[number];

/**
 * The report's ratings plus each one again under its shared id, and under its graph skill when the
 * article's level has one, for Compass. Unknown skills or ratings get no shared id.
 */
export function withSharedSkillIds(skills: Record<string, string>, articleLevel?: number): Record<string, string> {
  const out = { ...skills };
  const graph = articleLevel !== undefined && Object.hasOwn(GRAPH_SKILL_IDS_AT_LEVEL, articleLevel) ? GRAPH_SKILL_IDS_AT_LEVEL[articleLevel] : {};
  for (const [skill, rating] of Object.entries(skills)) {
    if (!(SKILL_RATINGS as readonly string[]).includes(rating)) continue;
    const id = Object.hasOwn(SHARED_SKILL_IDS, skill) ? SHARED_SKILL_IDS[skill as Skill] : null;
    if (id) out[id] = rating;
    const g = Object.hasOwn(graph, skill) ? graph[skill as Skill] : undefined;
    if (g) out[g] = rating;
  }
  return out;
}

export const RATINGS = ["Exceptional", "Strong", "Solid", "Developing", "Struggled"] as const;

/** One tutor turn: the message shown to the student and the progress it earned. */
export const REPLY_SCHEMA = {
  type: "object",
  properties: {
    message: { type: "string" },
    progressDelta: { type: "integer" },
  },
  required: ["message", "progressDelta"],
  additionalProperties: false,
} as const;

const skillRating = { type: "string", enum: [...SKILL_RATINGS] };

export const REPORT_SCHEMA = {
  type: "object",
  properties: {
    score: { type: "integer" },
    rating: { type: "string", enum: [...RATINGS] },
    comprehension: { type: "string" },
    depth: { type: "string" },
    engagement: { type: "string" },
    skills: {
      type: "object",
      properties: Object.fromEntries(SKILLS.map(s => [s, skillRating])),
      required: [...SKILLS],
      additionalProperties: false,
    },
    evidence: {
      type: "array",
      items: {
        type: "object",
        properties: {
          skill: { type: "string", enum: [...SKILLS] },
          quote: { type: "string" },
          shows: { type: "boolean" },
        },
        required: ["skill", "quote", "shows"],
        additionalProperties: false,
      },
    },
    summary: { type: "string" },
    nextStep: { type: "string" },
  },
  required: ["score", "rating", "comprehension", "depth", "engagement", "skills", "evidence", "summary", "nextStep"],
  additionalProperties: false,
} as const;

export interface ComprehensionReport {
  score: number;
  rating: (typeof RATINGS)[number];
  comprehension: string;
  depth: string;
  engagement: string;
  skills: Record<Skill, SkillRating>;
  /** shows: true if the quote demonstrates the skill, false if it shows the skill missing */
  evidence: { skill: Skill; quote: string; shows: boolean }[];
  summary: string;
  nextStep: string;
}

export type ReportConfidence = "high" | "medium" | "low";

/**
 * How much a guide should trust a report, from the shape of the conversation:
 * a forced close, too few exchanges, or very short answers give the report little to go on.
 */
export function reportConfidence(c: { forcedClose: boolean; exchangeCount: number; studentAvgWords: number }): ReportConfidence {
  if (c.forcedClose || c.exchangeCount < 3 || c.studentAvgWords < 4) return "low";
  if (c.studentAvgWords >= 8) return "high";
  return "medium";
}

/** Clamp a model-provided score into 1-100. */
export function clampScore(score: number): number {
  return Math.max(1, Math.min(100, Math.round(score)));
}

/** Rating bands from docs/conversation-design.md, so the label always agrees with the score. */
export function ratingForScore(score: number): (typeof RATINGS)[number] {
  if (score >= 85) return "Exceptional";
  if (score >= 70) return "Strong";
  if (score >= 55) return "Solid";
  if (score >= 40) return "Developing";
  return "Struggled";
}

// Letters and digits in any script; padded with spaces so matches fall on word boundaries
const normalize = (text: string) => ` ${text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;

/**
 * Keep only evidence quotes that actually appear in the student's messages (ignoring case and
 * punctuation), so guides never see words the student didn't write. At most 3.
 */
export function verifiedEvidence(
  evidence: ComprehensionReport["evidence"],
  studentMessages: string[],
): ComprehensionReport["evidence"] {
  const said = studentMessages.map(normalize);
  return evidence
    .filter(e => {
      const q = normalize(e.quote);
      return q.trim().length > 0 && said.some(s => s.includes(q));
    })
    .slice(0, 3);
}
