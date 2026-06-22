/**
 * Test suite for SM-2 algorithm (sm2.js)
 *
 * Run with Node.js (ES modules):
 *   node --experimental-vm-modules js/sm2.test.js
 * or with a test runner that supports ES modules.
 */

import {
  sm2_init,
  sm2_review,
  sm2_is_due,
  sm2_get_due_words,
  sm2_get_stats,
} from './sm2.js';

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
  assert(s.easinessFactor === 2.5, 'initial EF is 2.5');
  assert(s.interval === 0, 'initial interval is 0');
  assert(s.repetitions === 0, 'initial repetitions is 0');
  assert(s.lastReview === null, 'initial lastReview is null');
  assert(typeof s.nextReview === 'number', 'nextReview is a timestamp');
  assert(s.nextReview <= Date.now(), 'initial word is due immediately');
});

// 2. Perfect score (5) progression through all interval stages
test('perfect score (5) sequence', () => {
  let s = sm2_init('word-p');

  // First perfect review: repetitions 0 → interval 1
  s = sm2_review(s, 5);
  assert(s.repetitions === 1, 'rep 0→1 after first 5');
  assert(s.interval === 1, 'interval = 1 after first perfect');
  assert(s.easinessFactor > 2.5, 'EF increases for score 5');

  // Second perfect review: repetitions 1 → interval 6
  s = sm2_review(s, 5);
  assert(s.repetitions === 2, 'rep 1→2 after second 5');
  assert(s.interval === 6, 'interval = 6 after second perfect');

  // Third perfect review: interval = round(6 * EF)
  const ef3 = s.easinessFactor;
  s = sm2_review(s, 5);
  assert(s.repetitions === 3, 'rep 2→3 after third 5');
  assert(s.interval === Math.round(6 * ef3), 'interval = round(prev * EF)');

  // Fourth perfect review
  const prevInterval = s.interval;
  const ef4 = s.easinessFactor;
  s = sm2_review(s, 5);
  assert(s.repetitions === 4, 'rep 3→4 after fourth 5');
  assert(s.interval === Math.round(prevInterval * ef4), 'exponential growth');

  // EF should keep increasing with perfect scores
  assert(s.easinessFactor > 2.6, 'EF grows beyond 2.6 with repeated 5s');
});

// 3. Fail (score < 3) resets
test('fail resets repetitions and interval', () => {
  let s = sm2_init('word-f');

  // Build up some state
  s = sm2_review(s, 5); // rep=1, interval=1
  s = sm2_review(s, 5); // rep=2, interval=6
  s = sm2_review(s, 5); // rep=3, interval=round(6*EF)

  assert(s.repetitions >= 3, 'built up repetitions');
  assert(s.interval > 1, 'built up interval');

  const ef_before = s.easinessFactor;

  // Fail: score = 0 (complete blackout)
  s = sm2_review(s, 0);
  assert(s.repetitions === 0, 'repetitions reset to 0 on fail');
  assert(s.interval === 1, 'interval reset to 1 on fail');
  assert(s.easinessFactor < ef_before, 'EF decreases on fail');

  // Another fail: score = 2 (difficult but still < 3)
  s = sm2_review(s, 2);
  assert(s.repetitions === 0, 'repetitions stay 0');
  assert(s.interval === 1, 'interval stays 1');
});

// 4. is_due with past/future timestamps
test('is_due correctly identifies due words', () => {
  const s_past = sm2_init('due-past');
  const s_future = sm2_init('due-future');

  // Manipulate nextReview directly for testing
  s_past.nextReview = Date.now() - 86400000;   // 1 day ago
  s_future.nextReview = Date.now() + 86400000; // 1 day from now

  assert(sm2_is_due(s_past) === true, 'word due yesterday is due');
  assert(sm2_is_due(s_future) === false, 'word due tomorrow is not due');

  // Edge case: exactly now
  const s_now = sm2_init('due-now');
  s_now.nextReview = Date.now();
  assert(sm2_is_due(s_now) === true, 'word due right now is due');

  // Custom "now" parameter (2 days from now — s_future IS due by then)
  const customNow = Date.now() + 2 * 86400000; // 2 days from now
  assert(sm2_is_due(s_future, customNow) === true, 'custom now: future word becomes due');
  assert(sm2_is_due(s_past, customNow) === true, 'past word is still due with custom now');
});

// 5. get_stats aggregation
test('get_stats correctly aggregates word states', () => {
  const now = Date.now();

  // Fresh (new) word
  const s1 = sm2_init('word-new');

  // Due word (past nextReview, previously reviewed once)
  const s2 = sm2_init('word-due');
  s2.nextReview = now - 1000;
  s2.lastReview = now - 86400000;
  s2.repetitions = 1;

  // Mastered word (interval >= 21)
  const s3 = sm2_init('word-mastered');
  s3.interval = 30;
  s3.nextReview = now + 30 * 86400000;
  s3.repetitions = 5;

  // In progress, not due yet
  const s4 = sm2_init('word-progress');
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

// 6. Edge case: score = 3 (borderline correct)
test('score=3 correctly increments interval', () => {
  let s = sm2_init('word-3');
  s = sm2_review(s, 3); // first correct
  assert(s.repetitions === 1, 'score 3 increments repetitions');
  assert(s.interval === 1, 'score 3: first interval = 1');
  assert(s.easinessFactor < 2.5, 'score 3 decreases EF slightly');

  s = sm2_review(s, 3); // second correct
  assert(s.repetitions === 2, 'score 3 increments again');
  assert(s.interval === 6, 'score 3: second interval = 6');
});

// 7. Edge case: EF floor at 1.3
test('easiness factor never drops below 1.3', () => {
  let s = sm2_init('word-ef');

  // Repeatedly score 0 to drive EF down
  for (let i = 0; i < 20; i++) {
    s = sm2_review(s, 0);
  }

  assert(s.easinessFactor === 1.3, 'EF floors at 1.3');
});

// 8. Edge case: get_due_words returns correct IDs
test('get_due_words returns correct due word IDs', () => {
  const now = Date.now();

  const words = [
    sm2_init('a'), sm2_init('b'), sm2_init('c'),
  ];
  words[0].nextReview = now - 1000;  // due
  words[1].nextReview = now + 10000; // not due
  words[2].nextReview = now - 1;     // due

  const due = sm2_get_due_words(words);
  assert(due.length === 2, '2 words due');
  assert(due.includes('a'), 'word a is due');
  assert(due.includes('c'), 'word c is due');
  assert(!due.includes('b'), 'word b is not due');
});

// 9. Empty array edge case
test('empty array produces zero stats', () => {
  const stats = sm2_get_stats([]);

  assert(stats.total === 0, 'total = 0');
  assert(stats.due === 0, 'due = 0');
  assert(stats.mastered === 0, 'mastered = 0');
  assert(stats.new === 0, 'new = 0');

  const due = sm2_get_due_words([]);
  assert(due.length === 0, 'no due words');
});

// 10. Immutability: original state is not mutated
test('sm2_review does not mutate the original state', () => {
  const original = sm2_init('word-mut');
  const frozen = { ...original };

  const updated = sm2_review(original, 5);

  assert(original.easinessFactor === frozen.easinessFactor, 'EF unchanged');
  assert(original.interval === frozen.interval, 'interval unchanged');
  assert(original.repetitions === frozen.repetitions, 'repetitions unchanged');
  assert(original.nextReview === frozen.nextReview, 'nextReview unchanged');
  assert(original.lastReview === frozen.lastReview, 'lastReview unchanged');

  // Updated should differ
  assert(updated.interval !== original.interval, 'updated interval differs');
  assert(updated.repetitions !== original.repetitions, 'updated repetitions differs');
});

// ── Report ───────────────────────────────────────────────────────
console.log(`\n${'='.repeat(40)}`);
console.log(`Results: ${passed} passed, ${failed} failed`);
if (failed > 0) {
  process.exit(1);
}
