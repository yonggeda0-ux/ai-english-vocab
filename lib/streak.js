// ============================================================
// Streak — daily check-in + heatmap
//
// Single source of truth: the review_log journal (array of
// {date:'YYYY-MM-DD', count:N}), written ONLY by real review
// events (FSRS ratings from 认识/测验/复习模式). Card expansions
// and browsing do NOT count.
//
// Legacy migration: the old `aivocab.streak` key kept its own
// history map and was inflated by card expansions. On first load
// we merge its history dates into review_log (once), then ignore
// the legacy key going forward.
// ============================================================
(function () {
  'use strict';

  var JOURNAL_KEY = 'review_log';
  var LEGACY_STREAK_KEY = 'aivocab.streak';

  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  // Cross-realm safe Date check: works when a Date from another frame/window
  // is passed in (instanceof Date would return false across frames).
  function isDate(v) {
    return v != null && Object.prototype.toString.call(v) === '[object Date]';
  }

  function todayKey(d) {
    d = isDate(d) ? d : new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function addDays(d, n) {
    const r = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    r.setDate(r.getDate() + n);
    return r;
  }

  // ---- journal (review_log) storage ----

  function loadJournal() {
    try {
      const raw = localStorage.getItem(JOURNAL_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        if (Array.isArray(data)) return data;
      }
    } catch (e) { /* corrupted -> reset below */ }
    return [];
  }

  function saveJournal(log) {
    try { localStorage.setItem(JOURNAL_KEY, JSON.stringify(log)); } catch (e) {}
  }

  /** Merge the legacy aivocab.streak history into review_log, once. */
  function migrateLegacy() {
    try {
      if (localStorage.getItem('aivocab.streakMigrated') === '1') return;
      var raw = localStorage.getItem(LEGACY_STREAK_KEY);
      if (raw) {
        var legacy = JSON.parse(raw);
        if (legacy && legacy.history && !Array.isArray(legacy.history)) {
          var log = loadJournal();
          var byDate = {};
          log.forEach(function (e) { byDate[e.date] = (byDate[e.date] || 0) + (e.count || 0); });
          Object.keys(legacy.history).forEach(function (d) {
            var n = Number(legacy.history[d]) || 0;
            if (n > 0) byDate[d] = (byDate[d] || 0) + n;
          });
          var merged = Object.keys(byDate).map(function (d) { return { date: d, count: byDate[d] }; });
          merged.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
          saveJournal(merged);
        }
      }
      localStorage.setItem('aivocab.streakMigrated', '1');
    } catch (e) { /* never block startup on migration */ }
  }

  /** Add count reviews to today's journal entry. Call after EACH rating. */
  function recordReview(count, now) {
    count = Number(count) || 0;
    if (count <= 0) return;
    var log = loadJournal();
    var today = todayKey(now);
    var entry = null;
    for (var i = 0; i < log.length; i++) {
      if (log[i].date === today) { entry = log[i]; break; }
    }
    if (entry) {
      entry.count += count;
    } else {
      log.push({ date: today, count: count });
    }
    saveJournal(log);
  }

  /** Build a {dateKey: count} map from the journal. */
  function journalToHistory(log) {
    var history = {};
    (log || []).forEach(function (e) {
      if (e && e.date && e.count > 0) history[e.date] = (history[e.date] || 0) + e.count;
    });
    return history;
  }

  /** Longest run of consecutive days present in a history map. */
  function longestRun(history) {
    var keys = Object.keys(history || {}).sort();
    var best = 0, run = 0, prev = null;
    for (var i = 0; i < keys.length; i++) {
      if (prev && dateDiffDays(prev, keys[i]) === 1) { run++; } else { run = 1; }
      if (run > best) best = run;
      prev = keys[i];
    }
    return best;
  }

  function dateDiffDays(k1, k2) {
    var a = new Date(k1 + 'T00:00:00');
    var b = new Date(k2 + 'T00:00:00');
    return Math.round((b - a) / 86400000);
  }

  function getStats(now) {
    now = isDate(now) ? now : new Date();
    migrateLegacy();
    var log = loadJournal();
    var history = journalToHistory(log);
    var today = todayKey(now);
    var todayCount = history[today] || 0;

    // Current streak: consecutive days ending today (or yesterday, so the
    // streak doesn't visually reset to 0 the morning after a run).
    var checkDate = history[today] ? new Date(now.getFullYear(), now.getMonth(), now.getDate())
                                   : addDays(now, -1);
    var current = 0;
    while (current < 999) {
      if (history[todayKey(checkDate)]) {
        current++;
        checkDate = addDays(checkDate, -1);
      } else {
        break;
      }
    }

    // This-week sum (Mon..Sun; local)
    const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekday = (weekStart.getDay() + 6) % 7; // 0 = Monday
    weekStart.setDate(weekStart.getDate() - weekday);
    let thisWeek = 0;
    for (let i = 0; i < 7; i++) {
      const k = todayKey(addDays(weekStart, i));
      thisWeek += history[k] || 0;
    }

    var totalReviews = 0;
    for (var d in history) { if (history.hasOwnProperty(d)) totalReviews += history[d]; }

    return {
      current: current,
      longest: Math.max(longestRun(history), current),
      todayCount: todayCount,
      thisWeek: thisWeek,
      totalReviews: totalReviews,
      history: history,
      today: today,
      yesterday: todayKey(addDays(now, -1))
    };
  }

  function colorFor(count) {
    if (!count || count <= 0) return 0;
    if (count <= 2) return 1;
    if (count <= 5) return 2;
    if (count <= 10) return 3;
    return 4;
  }

  // Build 53 weeks x 7 days. Returns { weeks: [[day, ...7]], startDate, endDate }
  function buildMatrix(history, now) {
    now = isDate(now) ? now : new Date();
    // end on today; go back 53 weeks
    const endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    // Align to the most recent Sunday so each column is a Sun..Sat week.
    const dow = endDate.getDay(); // 0 = Sunday
    const weeks = [];
    let cursor = addDays(endDate, -dow - 52 * 7);
    for (let w = 0; w < 53; w++) {
      const col = [];
      for (let d = 0; d < 7; d++) {
        const date = addDays(cursor, w * 7 + d);
        const k = todayKey(date);
        const count = (history && history[k]) || 0;
        col.push({ date: date, key: k, count: count, level: colorFor(count), inFuture: date > endDate });
      }
      weeks.push(col);
    }
    return { weeks: weeks, startDate: cursor, endDate: endDate };
  }

  function renderHeatmap(container, history, now) {
    if (!container) return;
    now = isDate(now) ? now : new Date();
    container.innerHTML = '';
    container.classList.add('heatmap-root');

    const matrix = buildMatrix(history || {}, now);

    const monthLabels = document.createElement('div');
    monthLabels.className = 'heatmap-months';
    let lastMonth = -1;
    matrix.weeks.forEach(function (col, i) {
      const first = col[0];
      const m = first.date.getMonth();
      if (m !== lastMonth) {
        const span = document.createElement('span');
        span.textContent = (first.date.getMonth() + 1) + '月';
        span.style.gridColumn = (i + 1) + '';
        monthLabels.appendChild(span);
        lastMonth = m;
      }
    });
    container.appendChild(monthLabels);

    const grid = document.createElement('div');
    grid.className = 'heatmap-grid';
    matrix.weeks.forEach(function (col) {
      col.forEach(function (day) {
        const cell = document.createElement('div');
        cell.className = 'heatmap-cell level-' + day.level;
        if (day.inFuture) cell.classList.add('future');
        cell.title = day.key + (day.count ? ('  ·  ' + day.count + ' 次') : '  ·  未复习');
        grid.appendChild(cell);
      });
    });
    container.appendChild(grid);

    const legend = document.createElement('div');
    legend.className = 'heatmap-legend';
    legend.innerHTML = '<span>少</span>';
    for (let i = 0; i < 5; i++) {
      const l = document.createElement('span');
      l.className = 'heatmap-cell level-' + i;
      legend.appendChild(l);
    }
    const more = document.createElement('span');
    more.textContent = '多';
    legend.appendChild(more);
    container.appendChild(legend);
  }

  window.Streak = {
    todayKey: todayKey,
    recordReview: recordReview,
    loadJournal: loadJournal,
    journalToHistory: journalToHistory,
    getStats: getStats,
    renderHeatmap: renderHeatmap,
    colorFor: colorFor,
    buildMatrix: buildMatrix
  };
})();
