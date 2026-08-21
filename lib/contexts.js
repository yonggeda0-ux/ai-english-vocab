// ============================================================
// Contexts — per-word attached contexts (papers, blogs, projects, mined snippets)
// ============================================================
(function () {
  'use strict';

  const MAX_PER_WORD = 50;

  function wordKey(en) {
    return (en == null ? '' : String(en)).toLowerCase();
  }

  function _ensure(data) {
    return data && typeof data === 'object' ? data : {};
  }

  function uuid() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return 'c-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  }

  function list(wordEn) {
    const data = _ensure(Storage.load(Storage.KEYS.contexts));
    const k = wordKey(wordEn);
    return Array.isArray(data[k]) ? data[k].slice() : [];
  }

  function add(wordEn, ctx) {
    const data = _ensure(Storage.load(Storage.KEYS.contexts));
    const k = wordKey(wordEn);
    const arr = Array.isArray(data[k]) ? data[k].slice() : [];

    const entry = Object.assign({
      id: uuid(),
      type: 'other',
      title: '',
      url: '',
      snippet: '',
      note: '',
      created_at: new Date().toISOString()
    }, ctx || {});

    arr.unshift(entry); // newest first
    while (arr.length > MAX_PER_WORD) arr.pop();
    data[k] = arr;
    Storage.save(Storage.KEYS.contexts, data);
    return entry;
  }

  function remove(wordEn, id) {
    const data = _ensure(Storage.load(Storage.KEYS.contexts));
    const k = wordKey(wordEn);
    if (!Array.isArray(data[k])) return false;
    const next = data[k].filter(function (c) { return c && c.id !== id; });
    if (next.length === data[k].length) return false;
    data[k] = next;
    Storage.save(Storage.KEYS.contexts, data);
    return true;
  }

  function update(wordEn, id, patch) {
    const data = _ensure(Storage.load(Storage.KEYS.contexts));
    const k = wordKey(wordEn);
    if (!Array.isArray(data[k])) return false;
    let changed = false;
    data[k] = data[k].map(function (c) {
      if (!c || c.id !== id) return c;
      changed = true;
      return Object.assign({}, c, patch || {});
    });
    if (!changed) return false;
    Storage.save(Storage.KEYS.contexts, data);
    return true;
  }

  function all() {
    return _ensure(Storage.load(Storage.KEYS.contexts));
  }

  window.Contexts = {
    wordKey: wordKey,
    list: list,
    add: add,
    remove: remove,
    update: update,
    all: all,
    MAX_PER_WORD: MAX_PER_WORD
  };
})();