/**
 * Display helpers for the per-skill ratings in comprehension reports, shared by the
 * guide and admin views. Pure, so the summary can be tested without a database.
 */

import { SKILLS, type Skill } from "./report-schema";

export const SKILL_LABELS: Record<Skill, string> = {
  main_idea: "Main idea", key_details: "Key details", inference: "Inference", vocabulary: "Word meaning from context",
  text_structure: "Text structure", author_purpose: "Author's purpose", text_evidence: "Evidence from the text", connection: "Connection",
};

/** The areas guides see skills under, in the order standardized reading reports use */
export const SKILL_AREAS: { label: string; skills: Skill[] }[] = [
  { label: "Nonfiction: key ideas", skills: ["main_idea", "key_details", "inference"] },
  { label: "Nonfiction: craft and structure", skills: ["text_structure", "author_purpose", "text_evidence"] },
  { label: "Vocabulary", skills: ["vocabulary"] },
  { label: "Engagement", skills: ["connection"] },
];

export const SKILL_RATING_LABELS: Record<string, string> = {
  shown: "shown", partly: "partly", not_shown: "not shown", not_tested: "not tested",
};

export const SKILL_COLORS: Record<string, string> = {
  shown: "bg-[var(--c-good-soft)] text-[var(--c-good)]", partly: "bg-[var(--c-warn-soft)] text-[var(--c-warn)]",
  not_shown: "bg-[var(--c-miss-soft)] text-[var(--c-miss)]", not_tested: "bg-[var(--c-accent-soft)] text-[var(--muted)]",
};

export interface SkillSummaryRow {
  skill: Skill;
  label: string;
  /** Reports where this skill came up (anything but not_tested) */
  tested: number;
  shown: number;
  partly: number;
  notShown: number;
}

/**
 * Tally each skill across reports (newest first), using at most `limit` reports that
 * have skill ratings. Reports from before skills were rated are skipped.
 */
export function skillSummary(reports: { skills?: Record<string, string> | null }[], limit = 10): { rows: SkillSummaryRow[]; reports: number } {
  const rated = reports.filter(r => r.skills && Object.keys(r.skills).length > 0).slice(0, limit);
  const rows = SKILLS.map(skill => {
    const row: SkillSummaryRow = { skill, label: SKILL_LABELS[skill], tested: 0, shown: 0, partly: 0, notShown: 0 };
    for (const r of rated) {
      const rating = r.skills![skill];
      if (rating === "shown") row.shown++;
      else if (rating === "partly") row.partly++;
      else if (rating === "not_shown") row.notShown++;
      else continue;
      row.tested++;
    }
    return row;
  });
  return { rows, reports: rated.length };
}

export const REPORT_FLAGS = ["score_too_high", "score_too_low", "other"] as const;
export type ReportFlag = (typeof REPORT_FLAGS)[number];

export const REPORT_FLAG_LABELS: Record<ReportFlag, string> = {
  score_too_high: "Score too high",
  score_too_low: "Score too low",
  other: "Something else is off",
};
