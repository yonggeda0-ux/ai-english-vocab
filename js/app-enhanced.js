/**
 * app-enhanced.js — Review Mode & Learning Stats
 * Adds SM-2 spaced-repetition review to the AI English flashcard app.
 * 
 * Loaded via <script src="js/app-enhanced.js"> (NOT a module).
 * Must be loaded AFTER sm2.js, BEFORE the main inline script.
 *
 * Public API (exposed on window):
 *   initEnhanced()   — call after render() to bootstrap
 *   startReviewMode()— begin/end review session
 *   isReviewActive() — returns boolean
 *   getStats()       — returns {todayCount, mastered, streak, dueCount, totalWords}
 */

(function () {
  'use strict';

  // ============================================================
  // 1. localStorage Keys
  // ============================================================
  const SM2_STORAGE_KEY = 'sm2_states';
  const REVIEW_LOG_KEY = 'review_log';

  // ============================================================
  // 2. Module-level State
  // ============================================================
  let _reviewActive = false;
  let _reviewList = [];          // due word objects {en, cn, example, category}
  let _reviewIndex = 0;
  let _sessionScores = [];       // scores from current session
  let _sm2States = {};           // {wordEn: sm2State}
  
  // Saved original state (restored when review ends)
  let _origDisplayList = null;
  let _origCurrentIndex = 0;
  let _origFilter = 'all';
  let _origShuffled = false;

  // Cached DOM references
  let _statsBarEl = null;
  let _reviewBtnEl = null;
  let _ratingBarEl = null;
  let _completionEl = null;

  // ============================================================
  // 3. localStorage Data Management
  // ============================================================

  function getTodayStr() {
    const d = new Date();
    return (
      d.getFullYear() +
      '-' +
      String(d.getMonth() + 1).padStart(2, '0') +
      '-' +
      String(d.getDate()).padStart(2, '0')
    );
  }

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
      console.warn('[SM2] localStorage 数据损坏，已重置:', e.message);
    }
    return {};
  }

  function saveSM2Data(states) {
    try {
      localStorage.setItem(SM2_STORAGE_KEY, JSON.stringify(states));
    } catch (e) {
      console.error('[SM2] 保存失败:', e.message);
    }
  }

  function loadReviewLog() {
    try {
      const raw = localStorage.getItem(REVIEW_LOG_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        if (Array.isArray(data)) return data;
      }
    } catch (e) {
      console.warn('[ReviewLog] 数据损坏，已重置');
    }
    return [];
  }

  function saveReviewLog(log) {
    try {
      localStorage.setItem(REVIEW_LOG_KEY, JSON.stringify(log));
    } catch (e) {
      console.error('[ReviewLog] 保存失败:', e.message);
    }
  }

  /** Add count reviews to today's log entry. Call after EACH rating. */
  function addReviewEntry(count) {
    if (count <= 0) return;
    const log = loadReviewLog();
    const today = getTodayStr();
    const entry = log.find(function (e) { return e.date === today; });
    if (entry) {
      entry.count += count;
    } else {
      log.push({ date: today, count: count });
    }
    saveReviewLog(log);
  }

  /** Initialize SM-2 states for all vocab words that don't have one yet. */
  function initSM2States() {
    const states = loadSM2Data();
    let allWords;
    try {
      allWords = getAllVocab();
    } catch (e) {
      allWords = [];
    }
    let modified = false;
    for (let i = 0; i < allWords.length; i++) {
      const word = allWords[i];
      if (!states[word.en]) {
        states[word.en] = sm2_init(word.en);
        modified = true;
      }
    }
    if (modified) {
      saveSM2Data(states);
    }
    return states;
  }

  // ============================================================
  // 4. Stats Helpers
  // ============================================================

  function calcStreak(log) {
    if (!log || log.length === 0) return 0;
    const dateSet = new Set();
    for (let i = 0; i < log.length; i++) {
      if (log[i].count > 0) dateSet.add(log[i].date);
    }
    const today = getTodayStr();
    const checkDate = new Date();
    // If no review today, start checking from yesterday
    if (!dateSet.has(today)) {
      checkDate.setDate(checkDate.getDate() - 1);
    }
    let streak = 0;
    while (streak < 999) {
      // safety cap
      const ds =
        checkDate.getFullYear() +
        '-' +
        String(checkDate.getMonth() + 1).padStart(2, '0') +
        '-' +
        String(checkDate.getDate()).padStart(2, '0');
      if (dateSet.has(ds)) {
        streak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        break;
      }
    }
    return streak;
  }

  function getStats() {
    const allStates = Object.values(_sm2States);
    let allWords;
    try {
      allWords = getAllVocab();
    } catch (e) {
      allWords = [];
    }
    const log = loadReviewLog();
    const today = getTodayStr();
    const todayEntry = log.find(function (e) { return e.date === today; });

    let mastered = 0;
    let dueCount = 0;
    const now = Date.now();

    for (let i = 0; i < allStates.length; i++) {
      const s = allStates[i];
      if (s.interval >= 21) mastered++;
      if (s.nextReview <= now) dueCount++;
    }

    return {
      todayCount: todayEntry ? todayEntry.count : 0,
      mastered: mastered,
      streak: calcStreak(log),
      dueCount: dueCount,
      totalWords: allWords.length,
    };
  }

  // ============================================================
  // 5. DOM Creation
  // ============================================================

  function createStatsBar() {
    if (_statsBarEl) return;
    const bar = document.createElement('div');
    bar.id = 'enhancedStatsBar';
    bar.style.cssText =
      'width:100%;max-width:480px;padding:8px 24px 4px;' +
      'display:flex;justify-content:center;gap:18px;' +
      'font-size:13px;color:var(--text-secondary);flex-wrap:wrap;' +
      'font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;';

    bar.innerHTML =
      '<span>今日:<strong id="statToday" style="color:var(--accent);font-weight:600">0</strong></span>' +
      '<span>待复习:<strong id="statDue" style="color:var(--text);font-weight:600">0</strong></span>' +
      '<span>掌握:<strong id="statMastered" style="color:#34c759;font-weight:600">0</strong></span>' +
      '<span>连续:<strong id="statStreak" style="color:var(--accent);font-weight:600">0</strong>天</span>';

    // Insert between .header and .stats-bar
    const header = document.querySelector('.header');
    if (header && header.nextSibling) {
      header.parentNode.insertBefore(bar, header.nextSibling);
    } else {
      // Fallback: prepend to body or append after header
      const body = document.body;
      if (header) {
        header.insertAdjacentElement('afterend', bar);
      } else {
        body.insertBefore(bar, body.firstChild);
      }
    }
    _statsBarEl = bar;
  }

  function createReviewButton() {
    if (_reviewBtnEl) return;
    const btn = document.createElement('button');
    btn.id = 'startReviewBtn';
    btn.textContent = '📝 开始复习';
    btn.setAttribute('title', '开始间隔复习');
    btn.style.cssText =
      'background:var(--accent);color:white;border:1px solid var(--accent);' +
      'border-radius:20px;padding:4px 12px;font-size:12px;' +
      'cursor:pointer;transition:all 0.2s;font-weight:600;';

    btn.addEventListener('click', function () {
      startReviewMode();
    });

    const controls = document.querySelector('.controls');
    if (controls) {
      controls.appendChild(btn);
    }
    _reviewBtnEl = btn;
  }

  function createRatingBar() {
    if (_ratingBarEl) return;

    const bar = document.createElement('div');
    bar.id = 'ratingBar';
    bar.style.cssText =
      'display:none;width:100%;max-width:400px;margin:10px auto 0;padding:0 4px;';

    // Rating buttons row
    const row = document.createElement('div');
    row.style.cssText =
      'display:flex;gap:5px;justify-content:center;flex-wrap:wrap;';

    const ratings = [
      { score: 0, emoji: '😫', label: '完全忘记', bg: '#ff3b30' },
      { score: 1, emoji: '😰', label: '有印象',   bg: '#ff9500' },
      { score: 2, emoji: '😓', label: '困难',     bg: '#ffcc00' },
      { score: 3, emoji: '🙂', label: '勉强',     bg: '#34c759' },
      { score: 4, emoji: '😊', label: '正确',     bg: '#30b350' },
      { score: 5, emoji: '🤩', label: '轻松',     bg: '#007aff' },
    ];

    for (let i = 0; i < ratings.length; i++) {
      const r = ratings[i];
      const rb = document.createElement('button');
      rb.textContent = r.emoji + ' ' + r.label;
      rb.setAttribute('data-score', String(r.score));
      rb.style.cssText =
        'flex:1;min-width:48px;min-height:44px;' +
        'background:' + r.bg + ';color:white;border:none;border-radius:10px;' +
        'font-size:12px;font-weight:600;cursor:pointer;' +
        'transition:transform 0.1s;padding:6px 3px;white-space:nowrap;' +
        'font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;';

      rb.addEventListener('click', (function (score) {
        return function () { handleRating(score); };
      })(r.score));

      // Touch/mouse feedback
      rb.addEventListener('touchstart', function () { this.style.transform = 'scale(0.93)'; });
      rb.addEventListener('touchend', function () { this.style.transform = ''; });
      rb.addEventListener('mousedown', function () { this.style.transform = 'scale(0.93)'; });
      rb.addEventListener('mouseup', function () { this.style.transform = ''; });
      rb.addEventListener('mouseleave', function () { this.style.transform = ''; });

      row.appendChild(rb);
    }

    bar.appendChild(row);

    // Progress text
    const progress = document.createElement('div');
    progress.id = 'reviewProgress';
    progress.style.cssText =
      'text-align:center;font-size:12px;color:var(--text-secondary);' +
      'margin-top:6px;font-weight:500;';
    bar.appendChild(progress);

    // Append inside .card-container (after the card)
    const cardContainer = document.querySelector('.card-container');
    if (cardContainer) {
      cardContainer.appendChild(bar);
    }
    _ratingBarEl = bar;
  }

  function createCompletionScreen() {
    if (_completionEl) return;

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
  }

  // ============================================================
  // 6. Stats Display
  // ============================================================

  function updateStatsDisplay() {
    var stats = getStats();
    var todayEl = document.getElementById('statToday');
    var dueEl = document.getElementById('statDue');
    var masteredEl = document.getElementById('statMastered');
    var streakEl = document.getElementById('statStreak');

    if (todayEl) todayEl.textContent = String(stats.todayCount);
    if (dueEl) {
      if (stats.dueCount === 0 && stats.totalWords > 0 && stats.mastered === stats.totalWords) {
        dueEl.textContent = '🎉 全部掌握!';
        dueEl.style.color = '#34c759';
      } else if (stats.dueCount === 0 && stats.totalWords > 0) {
        dueEl.textContent = '0 (已全部复习)';
        dueEl.style.color = '';
      } else {
        dueEl.textContent = String(stats.dueCount);
        dueEl.style.color = '';
      }
    }
    if (masteredEl) masteredEl.textContent = String(stats.mastered);
    if (streakEl) streakEl.textContent = String(stats.streak);
  }

  // ============================================================
  // 7. Review Mode Helpers
  // ============================================================

  function updateReviewProgress() {
    var progress = document.getElementById('reviewProgress');
    if (progress) {
      progress.textContent = '复习 ' + (_reviewIndex + 1) + ' / ' + _reviewList.length;
    }
  }

  function showRatingButtons() {
    if (_ratingBarEl) _ratingBarEl.style.display = 'block';
  }

  function hideRatingButtons() {
    if (_ratingBarEl) _ratingBarEl.style.display = 'none';
  }

  function handleRating(score) {
    if (!_reviewActive) return;
    var word = _reviewList[_reviewIndex];
    if (!word) return;

    // Apply SM-2 algorithm
    var currentState = _sm2States[word.en] || sm2_init(word.en);
    _sm2States[word.en] = sm2_review(currentState, score);
    saveSM2Data(_sm2States);

    // Record in review log (save progress after EVERY rating)
    addReviewEntry(1);

    // Track session score
    _sessionScores.push(score);

    // Update stats display
    updateStatsDisplay();

    // Advance to next card
    hideRatingButtons();
    _reviewIndex++;

    if (_reviewIndex >= _reviewList.length) {
      // All done — show completion screen
      showCompletion();
    } else {
      // Show next card
      updateReviewProgress();

      // Temporarily override displayList & currentIndex so render() picks up the review card
      displayList = _reviewList;
      currentIndex = _reviewIndex;

      // Stop any TTS
      try { speechSynthesis.cancel(); } catch (e) { /* ignore */ }

      render();
    }
  }

  function showCompletion() {
    var totalReviewed = _sessionScores.length;
    var avgScore = totalReviewed > 0
      ? (_sessionScores.reduce(function (a, b) { return a + b; }, 0) / totalReviewed).toFixed(1)
      : '0';

    var statsEl = document.getElementById('completionStats');
    if (statsEl) {
      statsEl.textContent = '本次复习 ' + totalReviewed + ' 个单词 · 平均分 ' + avgScore;
    }

    if (_completionEl) {
      _completionEl.style.display = 'flex';
    }

    hideRatingButtons();

    // Restore original state
    displayList = _origDisplayList;
    currentIndex = _origCurrentIndex;
    currentFilter = _origFilter;
    isShuffled = _origShuffled;

    _reviewActive = false;
    _reviewList = [];

    updateStatsDisplay();

    // Restore review button appearance
    if (_reviewBtnEl) {
      _reviewBtnEl.textContent = '📝 开始复习';
      _reviewBtnEl.style.background = 'var(--accent)';
    }
  }

  function exitReviewMode() {
    if (_completionEl) {
      _completionEl.style.display = 'none';
    }
    hideRatingButtons();

    // Restore original state
    if (_origDisplayList !== null) {
      displayList = _origDisplayList;
    }
    currentIndex = _origCurrentIndex;
    currentFilter = _origFilter;
    isShuffled = _origShuffled;

    _reviewActive = false;
    _reviewList = [];
    _reviewIndex = 0;
    _sessionScores = [];

    // Re-render with original state
    render();
    updateStatsDisplay();

    if (_reviewBtnEl) {
      _reviewBtnEl.textContent = '📝 开始复习';
      _reviewBtnEl.style.background = 'var(--accent)';
    }
  }

  // ============================================================
  // 8. Card Expand/Collapse Interception
  // ============================================================
  // Replaces the old "flip" wrapper. The card no longer flips — it toggles
  // the bottom expansion panel. We still wrap a global function so the
  // streak-recording hook in patchToggleExpand fires reliably.

  function setupCardListener() {
    if (typeof window._toggleExpandOriginal !== 'undefined') return; // already wrapped

    var _orig = (typeof window.toggleAllExpand === 'function')
      ? window.toggleAllExpand
      : (typeof window.flipCard === 'function' ? window.flipCard : null);
    window._toggleExpandOriginal = _orig;

    if (typeof window.toggleAllExpand === 'function') {
      window.toggleAllExpand = function () {
        if (_orig) _orig.apply(this, arguments);
        // Review mode: rating bar is now permanent at the bottom of the page.
        // Nothing extra to do here — just keep the wrap so the streak hook fires.
      };
    }
  }

  // ============================================================
  // 9. Review Mode Entry
  // ============================================================

  function startReviewMode() {
    if (_reviewActive) {
      // Already reviewing — toggle off
      exitReviewMode();
      return;
    }

    // Ensure SM-2 data is initialized
    _sm2States = initSM2States();

    // Get all vocab words
    var allWords;
    try {
      allWords = getAllVocab();
    } catch (e) {
      allWords = [];
    }

    if (allWords.length === 0) {
      alert('暂无单词数据。');
      return;
    }

    // Filter to due words (sm2_is_due) + never-reviewed
    var now = Date.now();
    _reviewList = [];
    for (var i = 0; i < allWords.length; i++) {
      var word = allWords[i];
      var state = _sm2States[word.en];
      if (!state || sm2_is_due(state, now)) {
        _reviewList.push(word);
      }
    }

    if (_reviewList.length === 0) {
      alert('🎉 暂无需要复习的单词！所有单词都已掌握或未到复习时间。');
      return;
    }

    // Save original global state
    _origDisplayList = displayList;
    _origCurrentIndex = currentIndex;
    _origFilter = currentFilter;
    _origShuffled = isShuffled;

    // Activate review mode
    _reviewActive = true;
    _reviewIndex = 0;
    _sessionScores = [];

    // Override globals so render() draws the review card
    displayList = _reviewList;
    currentIndex = 0;

    // Update button appearance
    if (_reviewBtnEl) {
      _reviewBtnEl.textContent = '⏹ 退出复习';
      _reviewBtnEl.style.background = '#ff3b30';
    }

    // Stop any ongoing TTS
    try { speechSynthesis.cancel(); } catch (e) { /* ignore */ }

    // Render first card
    render();
    updateReviewProgress();
    hideRatingButtons();
  }

  // ============================================================
  // 10. Public API — bootstrap
  // ============================================================

  function initEnhanced() {
    // Load / initialize SM-2 data
    _sm2States = initSM2States();

    // Create DOM elements
    createStatsBar();
    createReviewButton();
    createRatingBar();
    createCompletionScreen();

    // Intercept card clicks for review mode
    setupCardListener();

    // Refresh stats display
    updateStatsDisplay();
  }

  function isReviewActive() {
    return _reviewActive;
  }

  // ============================================================
  // 11. Expose Public API on window
  // ============================================================
  window.initEnhanced = initEnhanced;
  window.isReviewActive = isReviewActive;
  window.startReviewMode = startReviewMode;
  window.getStats = getStats;

})();
