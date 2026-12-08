/**
 * Pure logic for level progression — no DB dependencies.
 * Extracted so we can unit-test without a database connection.
 */

export interface FeedMix {
  probeDirection: "up" | "down" | null;
  probePhase: number;
  probeStartDate: string | null;
  probeScores: number[];
}

export interface LevelEvalResult {
  action: "none" | "start_probe_up" | "start_probe_down" | "advance_probe" | "abort_probe" | "level_change" | "confidence_boost" | "guide_alert";
  newFeedMix?: FeedMix;
  newLevel?: number;
  alertMessage?: string;
}

/**
 * Whether a discussion score may move a student to easier articles. Off since December 2026:
 * the score rates how well a student talks about an article, not how well they read it, and it
 * does not fall as articles get harder. A real student was moved down a level on scores from
 * discussions cut off at the message limit. Until levels move on better evidence, a low score
 * starts no move-down trial, ends one already under way, and moves no one down during
 * placement. Moving up is unchanged, and an admin can still set any level by hand.
 */
export const SCORES_MOVE_DOWN = false;

export const DEFAULT_MIX: FeedMix = { probeDirection: null, probePhase: 0, probeStartDate: null, probeScores: [] };

/**
 * Trimmed mean: if >= 4 scores, drop the single lowest, then average the rest.
 * Otherwise plain average. Returns 0 for empty arrays.
 */
export function trimmedMean(scores: number[]): number {
  if (scores.length === 0) return 0;
  let s = [...scores];
  if (s.length >= 4) {
    s.sort((a, b) => a - b);
    s = s.slice(1); // drop lowest
  }
  return s.reduce((a, b) => a + b, 0) / s.length;
}

/**
 * Check if recent scores trigger an upward probe.
 * Unified rule: 3 of last 4 scores >= 80.
 */
export function checkUpwardTrigger(scores: { score: number }[]): boolean {
  const last4 = scores.slice(-4);
  if (last4.length < 4) return false;
  return last4.filter(s => s.score >= 80).length >= 3;
}

/**
 * Check if recent scores trigger a downward probe.
 * Unified rule: 2 consecutive scores < 60.
 */
export function checkDownwardTrigger(scores: { score: number }[]): boolean {
  const last2 = scores.slice(-2);
  if (last2.length < 2) return false;
  return last2.every(s => s.score < 60);
}

export function evaluateUpwardProbe(
  student: { name: string },
  feedMix: FeedMix,
  scores: { score: number; articleLevel: number }[],
  level: number,
): LevelEvalResult {
  const probeLevel = level + 1;
  // Every report on a probe-level article since the probe started, each once (the caller reads
  // them from the reports, see evaluateProgression); `scores` is not added again
  const allProbeScores = feedMix.probeScores;

  // Abort: 2 probe scores below 65
  const failedProbes = allProbeScores.filter(s => s < 65).length;
  if (failedProbes >= 2) {
    return {
      action: "abort_probe",
      newFeedMix: DEFAULT_MIX,
    };
  }

  // Phase 1 → Phase 2: 2 of first 3 probe scores >= 75
  if (feedMix.probePhase === 1 && allProbeScores.length >= 2) {
    const passing = allProbeScores.filter(s => s >= 75).length;
    if (passing >= 2) {
      return {
        action: "advance_probe",
        newFeedMix: { ...feedMix, probePhase: 2, probeScores: allProbeScores },
      };
    }
  }

  // Phase 2 → Level change: trimmedMean >= 75 with at least 3 probe scores
  if (feedMix.probePhase === 2 && allProbeScores.length >= 3) {
    if (trimmedMean(allProbeScores) >= 75) {
      return {
        action: "level_change",
        newLevel: probeLevel,
        newFeedMix: DEFAULT_MIX,
      };
    }
  }

  // Still gathering data
  return {
    action: "none",
    newFeedMix: { ...feedMix, probeScores: allProbeScores },
  };
}

export function evaluateDownwardProbe(
  student: { name: string },
  feedMix: FeedMix,
  scores: { score: number; articleLevel: number }[],
  level: number,
): LevelEvalResult {
  const probeLevel = level - 1;
  const recentBaseScores = scores.filter(s => s.articleLevel === level).slice(-3);
  // Every report on a probe-level article since the probe started, each once (see evaluateUpwardProbe)
  const allProbeScores = feedMix.probeScores;

  // Recovery: if base-level scores improve (>= 70 on last 2), stop probing down
  const last2Base = recentBaseScores.slice(-2);
  if (last2Base.length >= 2 && last2Base.every(s => s.score >= 70)) {
    return {
      action: "abort_probe",
      newFeedMix: DEFAULT_MIX,
    };
  }

  // Level change: trimmedMean >= 70 with at least 3 probe scores AND base still struggling
  if (allProbeScores.length >= 3) {
    const baseStillStruggling = recentBaseScores.length >= 2 && recentBaseScores.filter(s => s.score < 60).length >= 1;

    if (trimmedMean(allProbeScores) >= 70 && baseStillStruggling) {
      return {
        action: "level_change",
        newLevel: probeLevel,
        newFeedMix: DEFAULT_MIX,
      };
    }
  }

  // Increase mix if probe is going well
  if (feedMix.probePhase === 1 && allProbeScores.length >= 1 && allProbeScores[allProbeScores.length - 1] >= 75) {
    return {
      action: "advance_probe",
      newFeedMix: { ...feedMix, probePhase: 2, probeScores: allProbeScores },
    };
  }

  return {
    action: "none",
    newFeedMix: { ...feedMix, probeScores: allProbeScores },
  };
}

// ─── Early placement ─────────────────────────────────────────────────────────

/** The first sessions after onboarding are the placement window: no probing, only placement moves */
export const PLACEMENT_SESSIONS = 4;
/** Most levels placement may move a student in total (each move is one level) */
export const PLACEMENT_MAX_MOVES = 2;
/** A placement report this low moves the student down a level (the Frustration zone) */
export const PLACEMENT_DOWN_BELOW = 50;

/** Score that moves a student up during placement: the Excelling bar for their tier (85 at L1-L2, 90 at L3+) */
export function placementUpScore(level: number): number {
  return level <= 2 ? 85 : 90;
}

/**
 * Early placement. The starting level comes from grade alone, so during the first
 * PLACEMENT_SESSIONS reports one clear report at the student's current level moves them a level
 * straight away (no probe), at most PLACEMENT_MAX_MOVES times. Scores from articles at another
 * level (before a move) never count.
 *
 * @param scores oldest first, as getRecentScores returns them
 * @param movesSoFar level changes recorded for the student so far
 * @returns the new level, or null to hold
 */
export function placementMove(
  scores: { score: number; articleLevel: number }[],
  level: number,
  movesSoFar: number,
): number | null {
  if (scores.length === 0 || scores.length > PLACEMENT_SESSIONS || movesSoFar >= PLACEMENT_MAX_MOVES) return null;
  const latest = scores[scores.length - 1];
  if (latest.articleLevel !== level) return null;
  if (latest.score >= placementUpScore(level) && level < 6) return level + 1;
  if (SCORES_MOVE_DOWN && latest.score < PLACEMENT_DOWN_BELOW && level > 1) return level - 1;
  return null;
}

// ─── Probe serving (morning batch) ───────────────────────────────────────────

/** The level a probe tests, or null when the student isn't probing */
export function probeLevelOf(level: number, mix: FeedMix | null | undefined): number | null {
  if (!mix?.probeDirection) return null;
  if (mix.probeDirection === "down" && !SCORES_MOVE_DOWN) return null;
  const probe = mix.probeDirection === "up" ? level + 1 : level - 1;
  return probe >= 1 && probe <= 6 ? probe : null;
}

/**
 * How many of `n` articles served together go at the probe level: about 1 in 3 in phase 1 and
 * 2 in 3 in phase 2 (the same mix as getServingLevels), and at least one whenever anything is
 * served, so a probe gets its articles even on a day with only one or two new ones.
 */
export function probeServeCount(n: number, mix: FeedMix | null | undefined): number {
  if (n <= 0 || !mix?.probeDirection) return 0;
  if (mix.probeDirection === "down" && !SCORES_MOVE_DOWN) return 0;
  const share = mix.probePhase === 2 ? 2 / 3 : mix.probePhase === 1 ? 1 / 3 : 0;
  if (share === 0) return 0;
  return Math.min(n, Math.max(1, Math.round(n * share)));
}

/**
 * The order in which served articles are tried at the probe level: the ranked fill first, from
 * the end (the lowest-ranked pick), then the stories written for the student's own interests,
 * from the end too, so their top story stays at their usual level when the fill can carry the probe.
 */
export function probeSlotOrder(isOwn: boolean[]): number[] {
  const idx = isOwn.map((_, i) => i).reverse();
  return [...idx.filter(i => !isOwn[i]), ...idx.filter(i => isOwn[i])];
}
