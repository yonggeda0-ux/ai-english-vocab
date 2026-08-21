// ============================================================
// AI Vocab · Editorial
// ============================================================

(function () {
  'use strict';

  const $ = (s) => document.querySelector(s);

  const refs = {
    enText:        $('#enText'),
    pronIpa:       $('#pronIpa'),
    cnText:        $('#cnText'),
    exampleText:   $('#exampleText'),
    catTag:        $('#catTag'),
    categoryLabel: $('#categoryLabel'),
    categoryLabelMobile: $('#categoryLabelMobile'),
    wordNumber:    $('#wordNumber'),
    wordCategory:  $('#wordCategory'),
    currentIndex:  $('#currentIndex'),
    totalCount:    $('#totalCount'),
    currentIndexMobile: $('#currentIndexMobile'),
    totalCountMobile:   $('#totalCountMobile'),
    learnedCount:  $('#learnedCount'),
    remainingCount:$('#remainingCount'),
    dotsTrack:     $('#dotsTrack'),
    card:          $('#card'),
    cardBack:      $('#cardBack'),
    markKnownBtn:  $('#markKnownBtn'),
    markKnownLabel:$('#markKnownLabel'),
    speaker:       document.querySelector('[data-dom-id="speaker"]'),
    prevBtn:       document.querySelector('[data-dom-id="prev-card"]'),
    nextBtn:       document.querySelector('[data-dom-id="next-card"]'),
    filterWrap:    document.querySelector('#filterWrap'),
    filterToggle:  document.querySelector('[data-dom-id="filter-toggle"]'),
    filterMenu:    document.querySelector('[data-dom-id="filter-menu"]'),
    filterToggleMobile: document.querySelector('[data-dom-id="filter-toggle-mobile"]'),
    filterMenuMobile:   document.querySelector('[data-dom-id="filter-menu-mobile"]'),
    themeToggle:   document.querySelector('[data-dom-id="theme-toggle"]'),
    themeIcon:     $('#themeIcon'),
    shuffleToggle: document.querySelector('[data-dom-id="shuffle-toggle"]'),
    addBtn:        document.querySelector('[data-dom-id="add-word"]'),
    addModal:      $('#addModal'),
    addInput:      $('#addInput'),
    confirmAdd:    $('#confirmAdd'),
    cancelAdd:     $('#cancelAdd'),
    closeModal:    document.querySelector('[data-dom-id="close-modal"]'),
    toast:         $('#toast'),
    cardHint:      $('#cardHint'),
  };

  // ---- Data ----
  const ALL_VOCAB = (window.__VOCAB__ || []).map((w, i) => ({
    id: i,
    en: w.en,
    cn: w.cn,
    example: w.example || '',
    category: w.category || 'uncategorized',
  }));
  const CATEGORIES = ['all', ...Array.from(new Set(ALL_VOCAB.map(w => w.category)))];

  // ---- Storage ----
  const K = {
    known: 'aivocab.known',
    custom: 'aivocab.custom',
    index: 'aivocab.index',
    filter: 'aivocab.filter',
    theme: 'aivocab.theme',
    shuffle: 'aivocab.shuffle',
  };
  const load = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

  let state = {
    knownSet: new Set(load(K.known, [])),
    customList: load(K.custom, []),
    currentIdx: load(K.index, 0),
    filter: load(K.filter, 'all'),
    theme: load(K.theme, 'light'),
    shuffle: load(K.shuffle, false),
    shuffledOrder: [],
    backOpen: false,
  };

  // ---- Vocab helpers ----
  function getVocab() {
    const custom = state.customList.map((w, i) => ({
      id: ALL_VOCAB.length + i,
      en: w.en, cn: w.cn, example: w.example || '', category: 'custom',
    }));
    return [...ALL_VOCAB, ...custom];
  }
  function getFilteredVocab() {
    const all = getVocab();
    if (state.filter === 'all') return all;
    return all.filter(w => w.category === state.filter);
  }
  function getOrderedVocab() {
    const filtered = getFilteredVocab();
    if (state.shuffle) {
      if (state.shuffledOrder.length !== filtered.length) {
        const arr = filtered.slice();
        for (let i = arr.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        state.shuffledOrder = arr.map(w => filtered.indexOf(w));
      }
      return state.shuffledOrder.map(i => filtered[i]).filter(Boolean);
    }
    return filtered;
  }

  // ---- Render ----
  function render() {
    const ordered = getOrderedVocab();
    if (ordered.length === 0) {
      refs.enText.textContent = 'No words';
      refs.pronIpa.textContent = '';
      refs.catTag.textContent = state.filter;
      return;
    }
    if (state.currentIdx >= ordered.length) state.currentIdx = 0;
    const w = ordered[state.currentIdx];
    const known = state.knownSet.has(w.id);

    refs.enText.textContent = w.en;
    refs.pronIpa.textContent = getPronunciation(w.en);
    refs.cnText.textContent = w.cn;
    refs.exampleText.textContent = w.example;
    refs.catTag.textContent = w.category;
    refs.categoryLabel.textContent = prettyCategory(w.category);
    refs.categoryLabelMobile.textContent = prettyCategory(w.category);
    refs.wordNumber.textContent = `Word ${String(state.currentIdx + 1).padStart(3, '0')}`;
    refs.wordCategory.textContent = prettyCategory(w.category);

    refs.currentIndex.textContent = String(state.currentIdx + 1);
    refs.totalCount.textContent = String(ordered.length);
    refs.currentIndexMobile.textContent = String(state.currentIdx + 1);
    refs.totalCountMobile.textContent = String(ordered.length);

    const totalKnown = ordered.filter(w => state.knownSet.has(w.id)).length;
    refs.learnedCount.textContent = String(totalKnown);
    refs.remainingCount.textContent = String(ordered.length - totalKnown);

    refs.markKnownBtn.classList.toggle('is-known', known);
    refs.markKnownLabel.textContent = known ? '已掌握 ✓' : '已掌握';

    refs.cardBack.hidden = !state.backOpen;
    refs.cardHint.textContent = state.backOpen ? '点击收起' : '点击卡片查看释义';

    renderDots(ordered);
    renderFilterMenu();

    save(K.index, state.currentIdx);
  }

  function renderDots(ordered) {
    const slice = 20;
    const start = Math.max(0, Math.min(state.currentIdx - 9, ordered.length - slice));
    const html = [];
    for (let i = start; i < Math.min(ordered.length, start + slice); i++) {
      const w = ordered[i];
      const classes = ['dot-bar'];
      if (i === state.currentIdx) classes.push('is-current');
      html.push(`<span class="${classes.join(' ')}"></span>`);
    }
    refs.dotsTrack.innerHTML = html.join('');
  }

  function renderFilterMenu() {
    const counts = ALL_VOCAB.reduce((acc, w) => { acc[w.category] = (acc[w.category] || 0) + 1; return acc; }, {});
    counts.custom = (counts.custom || 0) + state.customList.length;
    const build = () => CATEGORIES.map(cat => {
      const count = cat === 'all' ? ALL_VOCAB.length + state.customList.length : (counts[cat] || 0);
      const isActive = state.filter === cat;
      return `<button type="button" role="menuitem" data-cat="${cat}" class="filter-item ${isActive ? 'is-active' : ''}">
        <span>${prettyCategory(cat)}</span>
        <span class="filter-item-meta">${count}</span>
      </button>`;
    }).join('');
    const html = build();
    refs.filterMenu.innerHTML = html;
    if (refs.filterMenuMobile) refs.filterMenuMobile.innerHTML = html;
    [refs.filterMenu, refs.filterMenuMobile].forEach(menu => {
      menu.querySelectorAll('.filter-item').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          selectFilter(btn.dataset.cat);
        });
      });
    });
  }

  function prettyCategory(c) {
    if (c === 'all') return '全部';
    const map = {
      'core-ml-terms': '核心机器学习',
      'chat-tools': '对话工具',
      'dev-tools': '开发工具',
      'media-tools': '媒体工具',
      'ai-ecosystem': 'AI 生态',
      'custom': '自定义',
    };
    return map[c] || c;
  }

  function getPronunciation(en) {
    if (typeof pronunciations === 'undefined' || !en) return '';
    const key = en.toLowerCase().replace(/[^a-z\s-]/g, '').trim();
    if (pronunciations[key]) return pronunciations[key];
    const cleaned = key.split('(')[0].trim();
    if (pronunciations[cleaned]) return pronunciations[cleaned];
    return '';
  }

  // ---- Actions ----
  function next() { state.currentIdx = (state.currentIdx + 1) % getOrderedVocab().length; state.backOpen = false; render(); }
  function prev() {
    const ordered = getOrderedVocab();
    state.currentIdx = (state.currentIdx - 1 + ordered.length) % ordered.length;
    state.backOpen = false;
    render();
  }
  function toggleKnown() {
    const w = getOrderedVocab()[state.currentIdx];
    if (!w) return;
    if (state.knownSet.has(w.id)) state.knownSet.delete(w.id);
    else state.knownSet.add(w.id);
    save(K.known, [...state.knownSet]);
    render();
  }
  function speakCurrent() {
    const w = getOrderedVocab()[state.currentIdx];
    if (!w || !('speechSynthesis' in window)) return;
    const u = new SpeechSynthesisUtterance(w.en);
    u.lang = 'en-US';
    u.rate = 0.9;
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  }
  function toggleBack() {
    state.backOpen = !state.backOpen;
    refs.cardBack.hidden = !state.backOpen;
    refs.cardHint.textContent = state.backOpen ? '点击收起' : '点击卡片查看释义';
  }
  function toggleFilterMenu(force) {
    const willOpen = force === true ? true : force === false ? false : refs.filterMenu.hasAttribute('hidden');
    if (willOpen) {
      refs.filterMenu.removeAttribute('hidden');
      refs.filterToggle.setAttribute('aria-expanded', 'true');
      refs.filterWrap.classList.add('is-open');
    } else {
      refs.filterMenu.setAttribute('hidden', '');
      refs.filterToggle.setAttribute('aria-expanded', 'false');
      refs.filterWrap.classList.remove('is-open');
    }
  }
  function toggleFilterMenuMobile(force) {
    const willOpen = force === true ? true : force === false ? false : refs.filterMenuMobile.hasAttribute('hidden');
    if (willOpen) {
      refs.filterMenuMobile.removeAttribute('hidden');
      refs.filterToggleMobile.setAttribute('aria-expanded', 'true');
    } else {
      refs.filterMenuMobile.setAttribute('hidden', '');
      refs.filterToggleMobile.setAttribute('aria-expanded', 'false');
    }
  }
  function selectFilter(cat) {
    state.filter = cat;
    save(K.filter, state.filter);
    state.currentIdx = 0;
    state.shuffledOrder = [];
    state.backOpen = false;
    render();
    toggleFilterMenu(false);
    toggleFilterMenuMobile(false);
  }
  function toggleShuffle() {
    state.shuffle = !state.shuffle;
    save(K.shuffle, state.shuffle);
    state.shuffledOrder = [];
    state.currentIdx = 0;
    render();
    showToast(state.shuffle ? '已开启随机模式' : '已关闭随机模式');
  }
  function applyTheme() {
    if (state.theme === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
    else document.documentElement.removeAttribute('data-theme');
    if (refs.themeIcon) {
      refs.themeIcon.setAttribute('data-lucide', state.theme === 'dark' ? 'moon' : 'sun');
    }
  }
  function toggleTheme() {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    save(K.theme, state.theme);
    applyTheme();
    showToast(state.theme === 'dark' ? '已切换深色' : '已切换浅色');
    if (typeof lucide !== 'undefined') lucide.createIcons();
  }
  function openAdd() { refs.addModal.removeAttribute('hidden'); setTimeout(() => refs.addInput.focus(), 50); }
  function closeAdd() { refs.addModal.setAttribute('hidden', ''); refs.addInput.value = ''; }
  function confirmAdd() {
    const en = (refs.addInput.value || '').trim();
    if (!en) { showToast('请输入英文单词'); return; }
    if (!/^[a-zA-Z\s\-']+$/.test(en)) { showToast('只能包含英文字母'); return; }
    state.customList.push({ en, cn: '(已添加，待编辑)', example: '', category: 'custom' });
    save(K.custom, state.customList);
    state.currentIdx = getVocab().length - state.customList.length;
    state.shuffledOrder = [];
    render();
    closeAdd();
    showToast(`已添加 ${en}`);
  }

  let toastTimer = null;
  function showToast(msg) {
    refs.toast.textContent = msg;
    refs.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { refs.toast.hidden = true; }, 1800);
  }

  // ---- Bind ----
  function bind() {
    refs.nextBtn.addEventListener('click', next);
    refs.prevBtn.addEventListener('click', prev);
    refs.markKnownBtn.addEventListener('click', (e) => { e.stopPropagation(); toggleKnown(); });
    refs.speaker.addEventListener('click', (e) => { e.stopPropagation(); speakCurrent(); });
    refs.card.addEventListener('click', (e) => { e.preventDefault(); toggleBack(); });
    refs.cardBack.addEventListener('click', () => { state.backOpen = false; render(); });
    refs.filterToggle.addEventListener('click', (e) => { e.stopPropagation(); toggleFilterMenu(); });
    refs.filterToggleMobile.addEventListener('click', (e) => { e.stopPropagation(); toggleFilterMenuMobile(); });
    document.addEventListener('click', (e) => {
      if (!refs.filterMenu.hasAttribute('hidden') &&
          !refs.filterMenu.contains(e.target) && !refs.filterToggle.contains(e.target)) {
        toggleFilterMenu(false);
      }
      if (refs.filterMenuMobile && !refs.filterMenuMobile.hasAttribute('hidden') &&
          !refs.filterMenuMobile.contains(e.target) && !refs.filterToggleMobile.contains(e.target)) {
        toggleFilterMenuMobile(false);
      }
    });
    refs.themeToggle.addEventListener('click', toggleTheme);
    refs.shuffleToggle.addEventListener('click', toggleShuffle);
    refs.addBtn.addEventListener('click', openAdd);
    refs.cancelAdd.addEventListener('click', closeAdd);
    refs.closeModal.addEventListener('click', closeAdd);
    refs.confirmAdd.addEventListener('click', confirmAdd);
    refs.addInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') confirmAdd();
      if (e.key === 'Escape') closeAdd();
    });
    refs.addModal.addEventListener('click', (e) => { if (e.target === refs.addModal) closeAdd(); });

    document.addEventListener('keydown', (e) => {
      if (e.target.matches('input, textarea')) return;
      if (!refs.addModal.hasAttribute('hidden')) return;
      if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); next(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
      else if (e.key === 'Enter' || e.key === 'f') { e.preventDefault(); toggleKnown(); }
      else if (e.key === 'p') { e.preventDefault(); speakCurrent(); }
      else if (e.key === 'r') { e.preventDefault(); toggleShuffle(); }
      else if (e.key === 'Escape') {
        if (!refs.filterMenu.hasAttribute('hidden')) toggleFilterMenu(false);
        else if (refs.filterMenuMobile && !refs.filterMenuMobile.hasAttribute('hidden')) toggleFilterMenuMobile(false);
      }
      else if (e.key === '?') showToast('← → 切换 · Enter 标记 · P 发音 · R 随机 · Esc 关闭菜单');
    });

    // Swipe
    let sx = 0, sy = 0;
    refs.card.addEventListener('touchstart', (e) => {
      sx = e.touches[0].clientX;
      sy = e.touches[0].clientY;
    }, { passive: true });
    refs.card.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].clientX - sx;
      const dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) {
        if (dx < 0) next(); else prev();
      }
    }, { passive: true });
  }

  // ---- Init ----
  function init() {
    applyTheme();
    bind();
    render();
    if (typeof lucide !== 'undefined') lucide.createIcons();
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
      if (state.theme === 'auto') applyTheme();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
