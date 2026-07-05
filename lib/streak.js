// ============================================================
// Streak — daily check-in + heatmap
// ============================================================
(function () {
  'use strict';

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

  function recordReview(now) {
    now = isDate(now) ? now : new Date();
    const data = Storage.load(Storage.KEYS.streak);
    const today = todayKey(now);
    const yesterday = todayKey(addDays(now, -1));

    data.history = data.history || {};
    data.history[today] = (data.history[today] || 0) + 1;
    data.totalReviews = (data.totalReviews || 0) + 1;

    if (data.lastReviewDate !== today) {
      if (data.lastReviewDate === yesterday) {
        data.current = (data.current || 0) + 1;
      } else {
        data.current = 1;
      }
      data.lastReviewDate = today;
    }

    if ((data.current || 0) > (data.longest || 0)) {
      data.longest = data.current;
    }

    Storage.save(Storage.KEYS.streak, data);
    return data;
  }

  function getStats(now) {
    now = isDate(now) ? now : new Date();
    const data = Storage.load(Storage.KEYS.streak);
    const today = todayKey(now);
    const todayCount = (data.history && data.history[today]) || 0;

    // compute "if they reviewed now, would the current streak increment or stay"
    const yesterday = todayKey(addDays(now, -1));
    const projectedCurrent = (data.current || 0);
    const projectedTodayCount = todayCount;

    // This-week sum (Mon..Sun; local)
    const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekday = (weekStart.getDay() + 6) % 7; // 0 = Monday
    weekStart.setDate(weekStart.getDate() - weekday);
    let thisWeek = 0;
    for (let i = 0; i < 7; i++) {
      const k = todayKey(addDays(weekStart, i));
      thisWeek += (data.history && data.history[k]) || 0;
    }

    return {
      current: data.current || 0,
      longest: data.longest || 0,
      todayCount: todayCount,
      projectedCurrent: projectedCurrent,
      thisWeek: thisWeek,
      totalReviews: data.totalReviews || 0,
      history: data.history || {},
      today: today,
      yesterday: yesterday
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
    getStats: getStats,
    renderHeatmap: renderHeatmap,
    colorFor: colorFor,
    buildMatrix: buildMatrix
  };
})();
