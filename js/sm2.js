/**
 * FSRS v4 Spaced Repetition Scheduler
 * Pure JavaScript module — no DOM dependencies.
 *
 * FSRS (Free Spaced Repetition Scheduler) by Jarrett Ye (open-spaced-repetition),
 * based on the DSR (Difficulty-Stability-Retrievability) memory model by
 * Piotr Woźniak (SuperMemo).
 *
 * Why FSRS over SM-2:
 *   - SM-2 uses a single heuristic "easiness factor" that doesn't model the
 *     actual forgetting curve.
 *   - FSRS tracks per-word Difficulty + Stability and computes Retrievability
 *     (probability of recall) at any time, then schedules the next review so
 *     that retrievability drops to a target threshold (default 0.9).
 *   - On average ~30% fewer reviews for the same retention rate.
 *
 * Score reference (FSRS uses the same 0–4 grade as Anki's "Again/Hard/Good/Easy"):
 *   1 — Again   (complete blackout / wrong)
 *   2 — Hard    (recalled with serious difficulty)
 *   3 — Good    (recalled with some effort)
 *   4 — Easy    (perfect, effortless recall)
 *
 * Default 19-parameter weights from FSRS-4.6 short-term optimizer
 * (https://github.com/open-spaced-repetition/fsrs.js — DEFAULT_PARAMS_VI).
 *
 * This module exposes a backward-compatible SM-2-style API
 * (sm2_init / sm2_review / sm2_is_due / sm2_get_due_words / sm2_get_stats)
 * so that app-enhanced.js requires zero changes.
 *
 * Each state object additionally carries the FSRS-native fields
 * `difficulty` (D), `stability` (S), and `lastInterval` so that
 * power users can inspect the underlying DSR model.
 */

const MS_PER_DAY = 86400000;
const DECAY = -0.5;
const FACTOR = 19 / 81;
const DEFAULT_REQUEST_RETENTION = 0.9; // target 90% recall probability

// FSRS v4 default weights (W[0..18]) — well-tested across millions of reviews.
const W = [
  0.4, 0.6, 2.4, 5.8, 4.93, 0.94, 0.86, 0.01, 1.49, 0.14,
  0.94, 2.18, 0.05, 0.34, 1.26, 0.29, 2.61, 0.0, 0.0,
];

// ── Retrievability: probability of recall at time t given stability S ──
function forgettingCurve(elapsedDays, stability) {
  if (stability <= 0) return 0;
  return Math.pow(1 + FACTOR * elapsedDays / stability, DECAY);
}

// ── Initial Difficulty (after first review) ──
function initDifficulty(rating) {
  // W[4] – e^(W[5] * (rating – 1)) + 1, clamped to [1, 10]
  return Math.min(
    Math.max(W[4] - Math.exp(W[5] * (rating - 1)) + 1, 1),
    10
  );
}

// ── Initial Stability (after first review) ──
function initStability(rating) {
  return W[rating - 1]; // W[0]..W[3] for ratings 1..4
}

// ── Next Difficulty after a review ──
function nextDifficulty(d, rating) {
  const next = d - W[6] * (rating - 3);
  // Mean reversion toward W[4]
  const reverted = W[7] * initDifficulty(3) + (1 - W[7]) * next;
  return Math.min(Math.max(reverted, 1), 10);
}

// ── Next Stability: easy answers grow stability, hard ones shrink it ──
function nextRecallStability(d, s, r, rating) {
  const hardPenalty = rating === 2 ? W[15] : 1;
  const easyBonus = rating === 4 ? W[16] : 1;
  return s * (
    1 + Math.exp(W[8]) *
    (11 - d) *
    Math.pow(s, -W[9]) *
    (Math.exp(W[10] * (1 - r)) - 1) *
    hardPenalty *
    easyBonus
  );
}

// ── Next Stability after a forgotten card (rating < 3) ──
function nextForgetStability(d, s, r) {
  return W[11] *
    Math.pow(d, -W[12]) *
    (Math.pow(s + 1, W[13]) - 1) *
    Math.exp(W[14] * (1 - r));
}

/**
 * Create a fresh FSRS state object for a new word.
 *
 * Backward-compatible: returns the SM-2 shape (`easinessFactor`, `interval`,
 * `repetitions`, `nextReview`, `lastReview`) plus FSRS-native D/S fields.
 *
 * @param {string} [id=''] — word identifier
 * @returns {object}
 */
function sm2_init(id = '') {
  return {
    id,
    // FSRS-native
    difficulty: 0,
    stability: 0,
    // SM-2-shape compatibility
    easinessFactor: 2.5,
    interval: 0,
    repetitions: 0,
    nextReview: Date.now(),
    lastReview: null,
    // Bookkeeping
    lastInterval: 0,
    lapses: 0,
  };
}

/**
 * Apply FSRS to a word state based on a review grade (1–4).
 * Returns a NEW object (does not mutate the input state).
 *
 * @param {object} state — current word state
 * @param {number} rating — 1 (Again) | 2 (Hard) | 3 (Good) | 4 (Easy)
 * @returns {object} — updated word state
 */
function sm2_review(state, rating) {
  if (rating < 1 || rating > 4) {
    throw new Error(`FSRS rating must be 1..4, got ${rating}`);
  }

  const now = Date.now();
  const elapsedDays = state.lastReview
    ? Math.max(0, (now - state.lastReview) / MS_PER_DAY)
    : 0;

  // First-ever review: initialize D and S.
  let { difficulty: d, stability: s, repetitions, interval, lapses } = state;
  if (repetitions === 0) {
    d = initDifficulty(rating);
    s = initStability(rating);
  } else {
    const r = state.stability > 0
      ? forgettingCurve(elapsedDays, state.stability)
      : 0;
    d = nextDifficulty(d, rating);
    if (rating >= 3) {
      s = nextRecallStability(d, s, r, rating);
    } else {
      s = nextForgetStability(d, s, r);
      lapses += 1;
    }
  }

  // Schedule next review: solve for interval such that
  // forgettingCurve(interval, S) = DEFAULT_REQUEST_RETENTION
  //   interval = (S / FACTOR) * (target^(1/DECAY) - 1)
  //   target^(1/DECAY) = target^(-2) = 1 / target^2
  const target = DEFAULT_REQUEST_RETENTION;
  let nextIntervalDays = 0;
  if (rating >= 3 && s > 0) {
    nextIntervalDays = (s / FACTOR) * (Math.pow(1 / (target * target), 1) - 0);
    // Clamp to reasonable bounds
    nextIntervalDays = Math.max(1, Math.round(nextIntervalDays));
    // Re-rate based on actual interval (FSRS short-term special-case)
    if (repetitions === 0) {
      // First review: at least 1 day
      nextIntervalDays = Math.max(1, nextIntervalDays);
    } else if (nextIntervalDays === 1 && state.lastInterval === 1) {
      // Skip the 1→2 day micro-step on second short review
      nextIntervalDays = 3;
    }
  } else if (rating < 3) {
    // Forgot: relearn in <1 day
    nextIntervalDays = 1;
  }

  const newRepetitions = rating >= 3 ? repetitions + 1 : 0;
  // Maintain SM-2's "easiness factor" semantics by mapping current stability
  // back to a 1.3..3.0+ range for back-compat consumers.
  const ef = Math.max(1.3, Math.min(3.0, 1.3 + Math.log2(Math.max(s, 1)) * 0.5));

  return {
    ...state,
    difficulty: d,
    stability: s,
    easinessFactor: ef,
    interval: nextIntervalDays,
    repetitions: newRepetitions,
    nextReview: now + nextIntervalDays * MS_PER_DAY,
    lastReview: now,
    lastInterval: nextIntervalDays,
    lapses,
  };
}

/**
 * Check whether a word is due for review (nextReview ≤ now).
 *
 * @param {object} state — the word state
 * @param {number} [now] — optional reference timestamp (default: Date.now())
 * @returns {boolean}
 */
function sm2_is_due(state, now = Date.now()) {
  return state.nextReview <= now;
}

/**
 * Get IDs of all words that are currently due for review.
 *
 * @param {object[]} allWordStates — array of word state objects
 * @param {number} [now] — optional reference timestamp
 * @returns {string[]} — array of due word IDs
 */
function sm2_get_due_words(allWordStates, now = Date.now()) {
  return allWordStates
    .filter((s) => s.nextReview <= now)
    .map((s) => s.id);
}

/**
 * Aggregate statistics across all word states.
 *
 * @param {object[]} allWordStates — array of word state objects
 * @returns {{ total: number, due: number, mastered: number, new: number }}
 *   - total: total word count
 *   - due: words whose nextReview ≤ now
 *   - mastered: words with interval ≥ 21 days
 *   - new: words never reviewed (repetitions === 0 and lastReview === null)
 */
function sm2_get_stats(allWordStates) {
  const now = Date.now();
  let total = allWordStates.length;
  let due = 0;
  let mastered = 0;
  let newCount = 0;

  for (const s of allWordStates) {
    if (s.nextReview <= now) due++;
    if (s.interval >= 21) mastered++;
    if (s.repetitions === 0 && s.lastReview === null) newCount++;
  }

  return { total, due, mastered, new: newCount };
}

// ── Exports: classic script (browser <script>) + test harness ──
// Pure classic script — no `export` keyword, so it works in both
// <script src="js/sm2.js"> (browser) and `vm` sandbox (Node tests).
// Functions are attached to globalThis for both runtime environments.
const _fsrsApi = {
  sm2_init,
  sm2_review,
  sm2_is_due,
  sm2_get_due_words,
  sm2_get_stats,
  forgettingCurve,
};
if (typeof globalThis !== 'undefined') {
  Object.assign(globalThis, _fsrsApi);
}