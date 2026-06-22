/**
 * SM-2 Spaced Repetition Algorithm
 * Pure JavaScript module — no DOM dependencies.
 *
 * Based on the SuperMemo 2 algorithm by Piotr Woźniak.
 *
 * Score reference:
 *   0 — 完全忘记 (complete blackout)
 *   1 — 错误但记得 (incorrect, but remembered upon seeing answer)
 *   2 — 困难 (incorrect, but answer felt easy to recall)
 *   3 — 勉强 (correct, but required serious effort)
 *   4 — 正确 (correct, after some hesitation)
 *   5 — 轻松 (perfect response)
 */

const MS_PER_DAY = 86400000;
const INITIAL_EASINESS = 2.5;
const MIN_EASINESS = 1.3;
/* eslint-disable no-unused-vars */

/**
 * Create a fresh SM-2 state object for a new word.
 *
 * @param {string} [id=''] — word identifier
 * @returns {{ id: string, easinessFactor: number, interval: number, repetitions: number, nextReview: number, lastReview: number | null }}
 */
function sm2_init(id = '') {
  return {
    id,
    easinessFactor: INITIAL_EASINESS,
    interval: 0,
    repetitions: 0,
    nextReview: Date.now(),
    lastReview: null,
  };
}

/**
 * Apply the SM-2 algorithm to a word state based on a review score.
 * Returns a NEW object (does not mutate the input state).
 *
 * @param {object} state — the current word state
 * @param {number} score — review score (0–5)
 * @returns {object} — updated word state
 */
function sm2_review(state, score) {
  let { easinessFactor, interval, repetitions } = state;

  if (score >= 3) {
    // Correct response — schedule next review
    if (repetitions === 0) {
      interval = 1;
    } else if (repetitions === 1) {
      interval = 6;
    } else {
      interval = Math.round(interval * easinessFactor);
    }
    repetitions += 1;
  } else {
    // Failed — reset
    interval = 1;
    repetitions = 0;
  }

  // Update easiness factor
  easinessFactor = Math.max(
    MIN_EASINESS,
    easinessFactor + (0.1 - (5 - score) * (0.08 + (5 - score) * 0.02))
  );

  return {
    ...state,
    easinessFactor,
    interval,
    repetitions,
    nextReview: Date.now() + interval * MS_PER_DAY,
    lastReview: Date.now(),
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
