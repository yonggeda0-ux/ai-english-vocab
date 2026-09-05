/**
 * app-enhanced.js — Review Mode & Unified Learning Stats
 *
 * Wires the FSRS scheduler (js/sm2.js) into the app as THE single
 * learning-state system:
 *   - 标记"认识"       → FSRS rating 4 (Easy), word leaves the review pool
 *   - 测验 答对/答错   → FSRS rating 3 (Good) / 1 (Again)
 *   - 复习模式评分     → FSRS rating 1..4 via the rating bar
 *   - Streak/今日统计  → derived from the review_log journal (lib/streak.js)
 *
 * Loaded via <script src="js/app-enhanced.js"> (NOT a module).
 * Must be loaded AFTER sm2.js and lib/streak.js, BEFORE the main inline script.
 *
 * Public API (window.Enhanced):
 *   init()            — call once at boot (after first render)
 *   rate(wordEn, r)   — record a 1..4 FSRS rating for a word
 *   reset(wordEn)     — forget a word's schedule (used when un-marking 认识)
 *   dueCount()        — words due for review (excluding already-known ones)
 *   startReviewMode() — begin/end a review session
 *   isReviewActive()  — boolean
 *   refreshStats()    — re-render header stats from the journal
 */

(function () {
  'use strict';

  const SM2_STORAGE_KEY = 'sm2_states';
  const REVIEW_CAP = 30; // max cards per review session

  // ============================================================
  // Module-level State
  // ============================================================
  let _reviewActive = false;
  let _reviewList = [];
  let _reviewIndex = 0;
  let _sessionScores = [];
  let _sm2States = {};

  let _origDisplayList = null;
  let _origCurrentIndex = 0;
  let _origFilter = 'all';
  let _origShuffled = false;

  let _reviewBtnEl = null;
  let _ratingBarEl = null;
  let _completionEl = null;

  // ============================================================
  // FSRS state persistence
  // ============================================================

  function loadSM2Data() {
    try {
      const raw = localStorage.getItem(SM2_STORAGE_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        if (typeof data === 'object' && data !== null && !Array.isArray(data)) {
          return data;
        }
      }
    } catch (e) {
      console.warn('[FSRS] localStorage 数据损坏，已重置:', e.message);
    }
    return {};
  }

  function saveSM2Data(states) {
    try {
      localStorage.setItem(SM2_STORAGE_KEY, JSON.stringify(states));
    } catch (e) {
      console.error('[FSRS] 保存失败:', e.message);
    }
  }

  function initSM2States() {
    _sm2States = loadSM2Data();
    let allWords;
    try { allWords = getAllVocab(); } catch (e) { allWords = []; }
    let modified = false;
    for (let i = 0; i < allWords.length; i++) {
      const word = allWords[i];
      if (!_sm2States[word.en]) {
        _sm2States[word.en] = sm2_init(word.en);
        modified = true;
      }
    }
    if (modified) saveSM2Data(_sm2States);
    return _sm2States;
  }

  // ============================================================
  // Public: rating / reset / due count
  // ============================================================

  /** Record a 1..4 FSRS rating. Also syncs the knownSet flag:
   *  rating 4 (轻松) => 认识, rating 1 (忘记) => 取消认识. */
  function rate(wordEn, rating) {
    if (typeof sm2_review !== 'function') return;
    if (rating < 1 || rating > 4) return;
    _sm2States = _sm2States && Object.keys(_sm2States).length ? _sm2States : initSM2States();
    const current = _sm2States[wordEn] || sm2_init(wordEn);
    _sm2States[wordEn] = sm2_review(current, rating);
    saveSM2Data(_sm2States);

    if (typeof knownSet !== 'undefined') {
      let knownChanged = false;
      if (rating === 4 && !knownSet.has(wordEn)) { knownSet.add(wordEn); knownChanged = true; }
      if (rating === 1 && knownSet.has(wordEn)) { knownSet.delete(wordEn); knownChanged = true; }
      if (knownChanged && typeof saveKnownSet === 'function') saveKnownSet();
    }

    // Every rating is a real review — the single journal entry point.
    if (window.Streak && Streak.recordReview) Streak.recordReview(1);
    refreshStats();
  }

  /** Reset a word's schedule (e.g. user un-marked 认识). */
  function reset(wordEn) {
    _sm2States = _sm2States && Object.keys(_sm2States).length ? _sm2States : initSM2States();
    _sm2States[wordEn] = sm2_init(wordEn);
    saveSM2Data(_sm2States);
  }

  /** Words due for review, excluding ones marked 认识. */
  function dueWords() {
    const now = Date.now();
    let allWords;
    try { allWords = getAllVocab(); } catch (e) { allWords = []; }
    const out = [];
    for (let i = 0; i < allWords.length; i++) {
      const word = allWords[i];
      if (typeof knownSet !== 'undefined' && knownSet.has(word.en)) continue;
      const state = _sm2States[word.en];
      if (!state || sm2_is_due(state, now)) out.push(word);
    }
    return out;
  }

  function dueCount() { return dueWords().length; }

  // ============================================================
  // Header stats (single writer for statStreak / statToday / statMastered)
  // ============================================================

  function refreshStats() {
    const stats = (window.Streak && Streak.getStats) ? Streak.getStats() : null;
    const todayEl = document.getElementById('statToday');
    const streakEl = document.getElementById('statStreak');
    const masteredEl = document.getElementById('statMastered');
    if (todayEl && stats) todayEl.textContent = String(stats.todayCount);
    if (streakEl && stats) streakEl.textContent = String(stats.current);
    if (masteredEl && typeof knownSet !== 'undefined') masteredEl.textContent = String(knownSet.size);

    // Review button doubles as the "due" indicator.
    if (_reviewBtnEl && !_reviewActive) {
      const due = dueCount();
      _reviewBtnEl.textContent = due > 0 ? ('📝 复习 ' + due) : '📝 开始复习';
    }
  }

  // ============================================================
  // DOM: review entry button + rating bar + completion screen
  // ============================================================

  function createReviewButton() {
    if (_reviewBtnEl) return _reviewBtnEl;
    const btn = document.createElement('button');
    btn.id = 'startReviewBtn';
    btn.type = 'button';
    btn.className = 'ctrl-btn';
    btn.setAttribute('title', '间隔复习（FSRS）');
    btn.setAttribute('aria-label', '开始间隔复习');
    btn.innerHTML = '<i class="ctrl-icon" data-lucide="repeat" aria-hidden="true"></i>' +
                    '<span class="ctrl-tip">复习</span>';
    btn.addEventListener('click', function () { startReviewMode(); });
    const controls = document.querySelector('.controls');
    // Insert next to the quiz button (before the divider) if present.
    const quizBtn = document.getElementById('quizBtn');
    if (quizBtn && quizBtn.parentNode === controls) {
      controls.insertBefore(btn, quizBtn.nextSibling);
    } else if (controls) {
      controls.appendChild(btn);
    }
    _reviewBtnEl = btn;
    return btn;
  }

  function createRatingBar() {
    if (_ratingBarEl) return _ratingBarEl;

    const bar = document.createElement('div');
    bar.id = 'ratingBar';
    bar.style.cssText =
      'display:none;width:100%;max-width:480px;margin:8px auto 0;padding:0 8px;';

    const row = document.createElement('div');
    row.style.cssText = 'display:flex;gap:6px;justify-content:center;';

    // FSRS grades — must stay within sm2_review's 1..4 domain.
    const ratings = [
      { score: 1, emoji: '😅', label: '忘记', bg: '#ff3b30' },
      { score: 2, emoji: '😔', label: '困难', bg: '#ff9500' },
      { score: 3, emoji: '🙂', label: '良好', bg: '#34c759' },
      { score: 4, emoji: '😄', label: '轻松', bg: '#007aff' },
    ];

    for (let i = 0; i < ratings.length; i++) {
      const r = ratings[i];
      const rb = document.createElement('button');
      rb.type = 'button';
      rb.textContent = r.emoji + ' ' + r.label;
      rb.setAttribute('data-score', String(r.score));
      rb.setAttribute('aria-label', '评分：' + r.label);
      rb.style.cssText =
        'flex:1;min-width:56px;min-height:44px;' +
        'background:' + r.bg + ';color:white;border:none;border-radius:10px;' +
        'font-size:13px;font-weight:600;cursor:pointer;' +
        'transition:transform 0.1s;padding:6px 3px;white-space:nowrap;';

      rb.addEventListener('click', (function (score) {
        return function () { handleRating(score); };
      })(r.score));

      rb.addEventListener('touchstart', function () { this.style.transform = 'scale(0.93)'; });
      rb.addEventListener('touchend', function () { this.style.transform = ''; });
      rb.addEventListener('mousedown', function () { this.style.transform = 'scale(0.93)'; });
      rb.addEventListener('mouseup', function () { this.style.transform = ''; });
      rb.addEventListener('mouseleave', function () { this.style.transform = ''; });

      row.appendChild(rb);
    }

    bar.appendChild(row);

    const progress = document.createElement('div');
    progress.id = 'reviewProgress';
    progress.style.cssText =
      'text-align:center;font-size:12px;color:var(--text-secondary);' +
      'margin-top:6px;font-weight:500;';
    bar.appendChild(progress);

    const cardContainer = document.querySelector('.card-container');
    if (cardContainer) cardContainer.appendChild(bar);
    _ratingBarEl = bar;
    return bar;
  }

  function createCompletionScreen() {
    if (_completionEl) return _completionEl;

    const el = document.createElement('div');
    el.id = 'completionScreen';
    el.style.cssText =
      'display:none;position:fixed;top:0;left:0;width:100%;height:100%;' +
      'background:var(--bg);z-index:1000;' +
      'flex-direction:column;align-items:center;justify-content:center;';

    el.innerHTML =
      '<div style="' +
        'background:var(--card-bg);border-radius:24px;padding:40px 30px;' +
        'box-shadow:var(--card-shadow);text-align:center;max-width:340px;width:90%;' +
      '">' +
        '<div style="font-size:64px;margin-bottom:16px;">✅</div>' +
        '<h2 style="font-size:22px;font-weight:700;color:var(--text);margin-bottom:6px;">复习完成！</h2>' +
        '<p id="completionStats" style="font-size:14px;color:var(--text-secondary);margin-bottom:24px;"></p>' +
        '<button id="completionCloseBtn" style="' +
          'padding:12px 32px;background:var(--accent);color:white;' +
          'border:none;border-radius:14px;font-size:16px;font-weight:600;' +
          'cursor:pointer;font-family:inherit;' +
        '">返回</button>' +
      '</div>';

    document.body.appendChild(el);
    el.querySelector('#completionCloseBtn').addEventListener('click', function () {
      exitReviewMode();
    });

    _completionEl = el;
    return el;
  }

  // ============================================================
  // Review session
  // ============================================================

  function updateReviewProgress() {
    const progress = document.getElementById('reviewProgress');
    if (progress) {
      progress.textContent = '复习 ' + (_reviewIndex + 1) + ' / ' + _reviewList.length;
    }
  }

  function handleRating(score) {
    if (!_reviewActive) return;
    const word = _reviewList[_reviewIndex];
    if (!word) return;

    rate(word.en, score);
    _sessionScores.push(score);

    hideRatingButtons();
    _reviewIndex++;

    if (_reviewIndex >= _reviewList.length) {
      showCompletion();
      return;
    }

    updateReviewProgress();
    // Override globals so render() draws the review card.
    displayList = _reviewList;
    currentIndex = _reviewIndex;

    try { if (window.TTS) TTS.stop(); else if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {}

    render();
    showRatingButtons();
  }

  function showRatingButtons() {
    if (_ratingBarEl) _ratingBarEl.style.display = 'block';
  }

  function hideRatingButtons() {
    if (_ratingBarEl) _ratingBarEl.style.display = 'none';
  }

  function showCompletion() {
    const totalReviewed = _sessionScores.length;
    const avgScore = totalReviewed > 0
      ? (_sessionScores.reduce(function (a, b) { return a + b; }, 0) / totalReviewed).toFixed(1)
      : '0';

    const statsEl = document.getElementById('completionStats');
    if (statsEl) {
      statsEl.textContent = '本次复习 ' + totalReviewed + ' 个单词 · 平均分 ' + avgScore;
    }

    if (_completionEl) _completionEl.style.display = 'flex';
    hideRatingButtons();
    restoreMainState();
    refreshStats();
  }

  function restoreMainState() {
    if (_origDisplayList !== null) {
      displayList = _origDisplayList;
      currentIndex = Math.min(_origCurrentIndex, Math.max(0, displayList.length - 1));
      currentFilter = _origFilter;
      isShuffled = _origShuffled;
    }
    _reviewActive = false;
    _reviewList = [];
    if (_reviewBtnEl) {
      _reviewBtnEl.classList.remove('active');
      _reviewBtnEl.setAttribute('aria-label', '开始间隔复习');
    }
  }

  function exitReviewMode() {
    if (_completionEl) _completionEl.style.display = 'none';
    hideRatingButtons();
    restoreMainState();
    _reviewIndex = 0;
    _sessionScores = [];
    render();
    refreshStats();
  }

  function startReviewMode() {
    if (_reviewActive) {
      exitReviewMode();
      return;
    }

    // Review and quiz mode both override displayList — don't mix them.
    if (typeof quizMode !== 'undefined' && quizMode && typeof toggleQuiz === 'function') {
      toggleQuiz();
    }

    _sm2States = initSM2States();

    // Due words first (most overdue at the front), then never-reviewed ones.
    const now = Date.now();
    let allWords;
    try { allWords = getAllVocab(); } catch (e) { allWords = []; }
    const due = [];
    const fresh = [];
    for (let i = 0; i < allWords.length; i++) {
      const word = allWords[i];
      if (typeof knownSet !== 'undefined' && knownSet.has(word.en)) continue;
      const state = _sm2States[word.en];
      if (!state) { fresh.push(word); continue; }
      if (state.repetitions === 0 && (!state.lastReview)) { fresh.push(word); continue; }
      if (sm2_is_due(state, now)) due.push(word);
    }
    due.sort(function (a, b) { return _sm2States[a.en].nextReview - _sm2States[b.en].nextReview; });

    _reviewList = due.concat(fresh).slice(0, REVIEW_CAP);

    if (_reviewList.length === 0) {
      if (window.Settings && Settings.toast) {
        Settings.toast('🎉 暂无需要复习的单词！', 'success');
      } else {
        alert('🎉 暂无需要复习的单词！所有单词都已掌握或未到复习时间。');
      }
      return;
    }

    // Save original state so we can restore on exit.
    _origDisplayList = displayList;
    _origCurrentIndex = currentIndex;
    _origFilter = currentFilter;
    _origShuffled = isShuffled;

    _reviewActive = true;
    _reviewIndex = 0;
    _sessionScores = [];

    if (_reviewBtnEl) {
      _reviewBtnEl.classList.add('active');
      _reviewBtnEl.textContent = '⏹ 退出复习';
      _reviewBtnEl.setAttribute('aria-label', '退出复习');
    }

    displayList = _reviewList;
    currentIndex = 0;

    try { if (window.TTS) TTS.stop(); else if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {}

    render();
    updateReviewProgress();
    showRatingButtons();
  }

  // ============================================================
  // Bootstrap
  // ============================================================

  function init() {
    initSM2States();
    createReviewButton();
    createRatingBar();
    createCompletionScreen();
    refreshStats();
    // Re-render the lucide icon inside the injected review button.
    if (window.lucide && typeof lucide.createIcons === 'function') {
      try { lucide.createIcons(); } catch (e) {}
    }
  }

  window.Enhanced = {
    init: init,
    rate: rate,
    reset: reset,
    dueCount: dueCount,
    startReviewMode: startReviewMode,
    exitReviewMode: exitReviewMode,
    isReviewActive: function () { return _reviewActive; },
    refreshStats: refreshStats,
  };
})();
