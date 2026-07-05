// ============================================================
// Mining — analyze free text against the vocab, extract matches & snippets
// ============================================================
(function () {
  'use strict';

  function escapeRegex(s) {
    return String(s || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  // Build pattern that matches the literal term with optional surrounding
  // punctuation but respects word boundaries on either side.
  function _termToRegex(term) {
    const parts = String(term || '').split(/\s+/).filter(Boolean).map(escapeRegex);
    if (parts.length === 0) return null;
    // Hyphens and parentheses inside the term should be literal (already escaped above).
    // We accept optional spaces between the parts to be lenient on user input.
    const inner = parts.length === 1
      ? parts[0]
      : parts.join('[\\s\\-_]+');
    return new RegExp('(^|[^A-Za-z0-9])(' + inner + ')(?=$|[^A-Za-z0-9])', 'gi');
  }

  // Pre-build a list of compiled matchers.
  function _buildMatchers(vocab) {
    const arr = Array.isArray(vocab) ? vocab : [];
    return arr
      .filter(function (w) { return w && w.en; })
      .map(function (w) {
        return { word: w, regex: _termToRegex(w.en), length: (w.en || '').length };
      })
      .filter(function (m) { return m.regex; })
      // Longer terms first so e.g. "fine-tuning" is matched before "fine".
      .sort(function (a, b) { return b.length - a.length; });
  }

  function analyze(text, vocab) {
    if (!text) return [];
    const matchers = _buildMatchers(vocab);
    const results = [];
    const seen = new Set();
    const t = String(text);

    matchers.forEach(function (m) {
      m.regex.lastIndex = 0;
      let r;
      while ((r = m.regex.exec(t)) !== null) {
        const lead = r[1] || '';
        const match = r[2];
        const leadLen = lead.length;
        const idx = r.index + leadLen;
        const len = match.length;
        const key = idx + ':' + len;
        if (seen.has(key)) continue;
        seen.add(key);
        results.push({
          word: m.word,
          idx: idx,
          length: len,
          matched: match,
          snippet: extractSnippet(t, idx, len)
        });
      }
    });

    // sort by appearance order
    results.sort(function (a, b) { return a.idx - b.idx; });
    return results;
  }

  // Find the sentence (English punctuation) around the match.
  function extractSnippet(text, idx, length) {
    if (text == null || typeof idx !== 'number') return '';
    const t = String(text);
    if (idx < 0 || idx >= t.length) return '';
    const startPunc = '.!?;\n';
    const endPunc = '.!?;\n';

    let s = idx - 1;
    while (s >= 0 && startPunc.indexOf(t[s]) === -1) s--;
    s++;

    let e = idx + length;
    while (e < t.length && endPunc.indexOf(t[e]) === -1) e++;
    if (e < t.length) e++;

    let snippet = t.slice(s, e).trim();
    return snippet;
  }

  // Detect an arXiv paper reference in free text. Returns null if none found.
  // Accepts modern arXiv ids (YYMM.NNNNN, 4-5 digits after the dot), with optional version suffix.
  //   https://arxiv.org/abs/2401.01234
  //   https://arxiv.org/abs/2401.01234v2
  //   https://arxiv.org/pdf/2401.01234.pdf
  //   arXiv:2401.01234
  // Returns { url, id, version } with the canonical abs URL, or null.
  function extractArxiv(text) {
    if (!text || typeof text !== 'string') return null;
    const patterns = [
      /https?:\/\/arxiv\.org\/abs\/(\d{4}\.\d{4,5})(v\d+)?/i,
      /https?:\/\/arxiv\.org\/pdf\/(\d{4}\.\d{4,5})(v\d+)?(?:\.pdf)?/i,
      /\barxiv\s*:\s*(\d{4}\.\d{4,5})(v\d+)?/i,
    ];
    for (let i = 0; i < patterns.length; i++) {
      const m = text.match(patterns[i]);
      if (m) {
        const id = m[1];
        return {
          url: 'https://arxiv.org/abs/' + id + (m[2] || ''),
          id: id,
          version: m[2] || '',
        };
      }
    }
    return null;
  }

  window.Mining = {
    analyze: analyze,
    extractSnippet: extractSnippet,
    extractArxiv: extractArxiv
  };
})();
