/**
 * Test suite for FSRS scheduler (sm2.js)
 *
 * Run with Node.js:
 *   node js/sm2.test.js
 *
 * Loads sm2.js into a `vm` sandbox so it can be used as a classic
 * script (matching the browser <script src="js/sm2.js"> consumption).
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const SRC = fs.readFileSync(
  path.join(__dirname, 'sm2.js'),
  'utf8'
);

const sandbox = { console, Date, Math, Object, globalThis: {} };
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(SRC, sandbox);

const {
  sm2_init,
  sm2_review,
  sm2_is_due,
  sm2_get_due_words,
  sm2_get_stats,
  forgettingCurve,
} = sandbox;

// ── Minimal test runner ──────────────────────────────────────────
let passed = 0;
let failed = 0;

function assert(condition, description) {
  if (condition) {
    passed++;
  } else {
    failed++;
    console.error(`  FAIL: ${description}`);
  }
}

function test(name, fn) {
  console.log(`\n${name}`);
  try {
    fn();
  } catch (e) {
    failed++;
    console.error(`  ERROR: ${name} — ${e.message}`);
  }
}

// ── Test cases ───────────────────────────────────────────────────

// 1. Fresh state
test('fresh state initialization', () => {
  const s = sm2_init('word-1');

  assert(s.id === 'word-1', 'id is set');
  assert(s.difficulty === 0, 'initial difficulty is 0 (set after first review)');
  assert(s.stability === 0, 'initial stability is 0 (set after first review)');
  assert(s.interval === 0, 'initial interval is 0');
  assert(s.repetitions === 0, 'initial repetitions is 0');
  assert(s.lastReview === null, 'initial lastReview is null');
  assert(typeof s.nextReview === 'number', 'nextReview is a timestamp');
  assert(s.nextReview <= Date.now(), 'initial word is due immediately');
  assert(s.easinessFactor === 2.5, 'initial EF is 2.5 (back-compat)');
});

// 2. First review with each grade (1..4)
test('first review initializes D and S by grade', () => {
  for (const grade of [1, 2, 3, 4]) {
    const s = sm2_review(sm2_init('w-' + grade), grade);
    assert(s.repetitions === (grade >= 3 ? 1 : 0),
      `grade ${grade}: repetitions is ${grade >= 3 ? 1 : 0}`);
    assert(s.interval >= 1, `grade ${grade}: interval is at least 1 day`);
    assert(s.difficulty >= 1 && s.difficulty <= 10,
      `grade ${grade}: difficulty in [1,10], got ${s.difficulty}`);
    assert(s.stability > 0, `grade ${grade}: stability > 0, got ${s.stability}`);
    // Easy → highest stability; Again → lowest
    if (grade === 4) {
      assert(s.stability >= 4, `grade 4 has high initial stability (got ${s.stability})`);
    }
    if (grade === 1) {
      assert(s.stability <= 1, `grade 1 has low initial stability (got ${s.stability})`);
    }
    assert(s.lastReview !== null, `grade ${grade}: lastReview is set`);
    assert(s.nextReview > Date.now() - 1000, `grade ${grade}: nextReview is in the future`);
  }
});

// 3. Forgetting curve sanity
test('forgettingCurve returns 1.0 at elapsed=0 and decays', () => {
  const r0 = forgettingCurve(0, 5);
  const r1 = forgettingCurve(1, 5);
  const r10 = forgettingCurve(10, 5);
  const r100 = forgettingCurve(100, 5);

  assert(Math.abs(r0 - 1) < 1e-9, 'R(0) = 1.0');
  assert(r1 < 1 && r1 > 0, 'R(1) ∈ (0, 1)');
  assert(r10 < r1, 'R is monotonically decreasing');
  assert(r100 < r10, 'R continues to decrease');
  assert(r100 > 0, 'R never hits exactly 0 (only approaches)');
});

// 4. Repeated good reviews grow stability and interval
test('successive Good reviews grow interval', () => {
  let s = sm2_init('word-good');
  for (let i = 0; i < 5; i++) {
    s = sm2_review(s, 3); // Good
    assert(s.repetitions === i + 1, `after ${i + 1} reviews: repetitions = ${i + 1}`);
    assert(s.interval >= 1, `after ${i + 1} reviews: interval >= 1`);
    assert(s.stability > 0, `after ${i + 1} reviews: stability > 0`);
    if (i >= 1) {
      // From the second review onward, interval should be >= 3 days
      // (FSRS short-term override skips the 1→2 micro-step)
      assert(s.interval >= 3,
        `after ${i + 1} reviews: interval >= 3, got ${s.interval}`);
    }
  }
  // Final stability should be substantial
  // (FSRS default weights are conservative — 5 Good reviews yields S ~2-3
  //  because target_retention is 0.9, not 0.95)
  assert(s.stability > 2, `mature word has stability > 2, got ${s.stability}`);
});

// 5. Easy grows faster than Good; Hard grows slower
test('Easy > Good > Hard in stability growth', () => {
  const seed = sm2_init;
  let s_easy = seed('e'); for (let i = 0; i < 4; i++) s_easy = sm2_review(s_easy, 4);
  let s_good = seed('g'); for (let i = 0; i < 4; i++) s_good = sm2_review(s_good, 3);
  let s_hard = seed('h'); for (let i = 0; i < 4; i++) s_hard = sm2_review(s_hard, 2);

  assert(s_easy.interval > s_good.interval, `Easy interval (${s_easy.interval}) > Good (${s_good.interval})`);
  assert(s_good.interval > s_hard.interval, `Good interval (${s_good.interval}) > Hard (${s_hard.interval})`);
  assert(s_easy.stability > s_good.stability, 'Easy stability > Good stability');
  assert(s_good.stability > s_hard.stability, 'Good stability > Hard stability');
});

// 6. Failed review resets repetitions and bumps lapses
test('fail resets repetitions and increments lapses', () => {
  let s = sm2_init('word-f');
  s = sm2_review(s, 4); // build up
  s = sm2_review(s, 4);
  const reps_before = s.repetitions;
  const lapses_before = s.lapses;
  assert(reps_before >= 2, 'built up repetitions');

  s = sm2_review(s, 1); // Again
  assert(s.repetitions === 0, 'repetitions reset to 0 on fail');
  assert(s.interval === 1, 'interval reset to 1 day on fail');
  assert(s.lapses === lapses_before + 1, 'lapses incremented on fail');
});

// 7. is_due with past/future timestamps
test('is_due correctly identifies due words', () => {
  const s_past = sm2_init('due-past');
  const s_future = sm2_init('due-future');

  s_past.nextReview = Date.now() - 86400000;
  s_future.nextReview = Date.now() + 86400000;

  assert(sm2_is_due(s_past) === true, 'word due yesterday is due');
  assert(sm2_is_due(s_future) === false, 'word due tomorrow is not due');

  const s_now = sm2_init('due-now');
  s_now.nextReview = Date.now();
  assert(sm2_is_due(s_now) === true, 'word due right now is due');

  const customNow = Date.now() + 2 * 86400000;
  assert(sm2_is_due(s_future, customNow) === true, 'custom now: future word becomes due');
});

// 8. get_stats aggregation
test('get_stats correctly aggregates word states', () => {
  const now = Date.now();

  const s1 = sm2_init('word-new');          // new
  const s2 = sm2_init('word-due');          // due, reviewed once
  s2.nextReview = now - 1000;
  s2.lastReview = now - 86400000;
  s2.repetitions = 1;

  const s3 = sm2_init('word-mastered');     // mastered (interval >= 21)
  s3.interval = 30;
  s3.nextReview = now + 30 * 86400000;
  s3.repetitions = 5;

  const s4 = sm2_init('word-progress');     // in-progress, not due
  s4.interval = 10;
  s4.nextReview = now + 10 * 86400000;
  s4.repetitions = 3;
  s4.lastReview = now;

  const stats = sm2_get_stats([s1, s2, s3, s4]);

  assert(stats.total === 4, 'total = 4');
  assert(stats.due === 2, 'due = 2 (new + past word)');
  assert(stats.mastered === 1, 'mastered = 1 (interval 30)');
  assert(stats.new === 1, 'new = 1 (never reviewed)');
});

// 9. Boundary: invalid rating throws
test('invalid rating throws', () => {
  try {
    sm2_review(sm2_init('x'), 0);
    assert(false, 'rating 0 should throw');
  } catch (e) {
    assert(/rating/.test(e.message), 'error message mentions rating');
  }
  try {
    sm2_review(sm2_init('x'), 5);
    assert(false, 'rating 5 should throw');
  } catch (e) {
    assert(true, 'rating 5 throws');
  }
});

// 10. Immutability: original state is not mutated
test('sm2_review does not mutate the original state', () => {
  const original = sm2_init('word-mut');
  const frozen = { ...original };

  const updated = sm2_review(original, 3);

  assert(original.easinessFactor === frozen.easinessFactor, 'EF unchanged');
  assert(original.interval === frozen.interval, 'interval unchanged');
  assert(original.repetitions === frozen.repetitions, 'repetitions unchanged');
  assert(original.nextReview === frozen.nextReview, 'nextReview unchanged');
  assert(original.lastReview === frozen.lastReview, 'lastReview unchanged');
  assert(original.difficulty === frozen.difficulty, 'difficulty unchanged');
  assert(original.stability === frozen.stability, 'stability unchanged');

  assert(updated.interval !== original.interval, 'updated interval differs');
  assert(updated.repetitions !== original.repetitions, 'updated repetitions differs');
  assert(updated.lastReview !== original.lastReview, 'updated lastReview differs');
});

// 11. Empty array edge case
test('empty array produces zero stats', () => {
  const stats = sm2_get_stats([]);
  assert(stats.total === 0, 'total = 0');
  assert(stats.due === 0, 'due = 0');
  assert(stats.mastered === 0, 'mastered = 0');
  assert(stats.new === 0, 'new = 0');

  const due = sm2_get_due_words([]);
  assert(due.length === 0, 'no due words');
});

// 12. get_due_words returns correct IDs
test('get_due_words returns correct due word IDs', () => {
  const now = Date.now();
  const words = [sm2_init('a'), sm2_init('b'), sm2_init('c')];
  words[0].nextReview = now - 1000;
  words[1].nextReview = now + 10000;
  words[2].nextReview = now - 1;

  const due = sm2_get_due_words(words);
  assert(due.length === 2, '2 words due');
  assert(due.includes('a'), 'word a is due');
  assert(due.includes('c'), 'word c is due');
  assert(!due.includes('b'), 'word b is not due');
});

// ── Report ───────────────────────────────────────────────────────
console.log(`\n${'='.repeat(40)}`);
console.log(`Results: ${passed} passed, ${failed} failed`);
if (failed > 0) {
  process.exit(1);
}