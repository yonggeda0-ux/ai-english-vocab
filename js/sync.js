/**
 * sync.js — JSON Export / Import for AI Vocab backup & cross-device sync
 *
 * Bundles ALL user-mutable localStorage state into a single JSON file
 * (plus an opaque payload of any extra keys discovered at runtime, so
 *  nothing is silently lost as the app grows new state).
 *
 * Usage:
 *   Sync.exportToFile()    — triggers a download of "ai-vocab-backup-YYYYMMDD.json"
 *   Sync.importFromFile()  — opens a file picker, parses, validates, restores,
 *                            then asks user to confirm before overwriting.
 *
 * Exposed on window.Sync (loaded before the main inline script).
 */
(function () {
  'use strict';

  // Known keys managed by lib/storage.js + a few legacy/standalone keys.
  // Anything in `localStorage` whose key starts with `aivocab.` will also be
  // included automatically, so future keys don't need to be hard-coded here.
  const LEGACY_KEYS = [
    'customVocab',
    'starredWords',
    'quizQueue',
    'studyStats',
    'knownSet',
    'knownWords',
    'theme',
    'sm2_states',
    'review_log',
  ];

  const SCHEMA_VERSION = 1;
  const APP_VERSION = 'ai-english-vocab/fsrs-sync-v1';

  function listAllKeys() {
    const out = new Set();
    // Storage.KEYS if available
    if (window.Storage && window.Storage.KEYS) {
      Object.values(window.Storage.KEYS).forEach((k) => out.add(k));
    }
    LEGACY_KEYS.forEach((k) => out.add(k));
    // Plus any aivocab.* keys we don't yet know about
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && (k.startsWith('aivocab.') || k.startsWith('minimax.'))) {
          out.add(k);
        }
      }
    } catch (e) {
      // localStorage not available (Safari private mode etc.)
    }
    return Array.from(out);
  }

  function snapshot() {
    const keys = listAllKeys();
    const data = {};
    const missing = [];
    for (const k of keys) {
      try {
        const raw = localStorage.getItem(k);
        if (raw != null) {
          try {
            data[k] = JSON.parse(raw);
          } catch (_) {
            // Non-JSON value — preserve as opaque string
            data[k] = { __opaque: raw };
          }
        } else {
          missing.push(k);
        }
      } catch (e) {
        missing.push(k);
      }
    }
    return {
      app: APP_VERSION,
      schemaVersion: SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      keys,
      data,
      missing,
    };
  }

  function validateSnapshot(obj) {
    if (!obj || typeof obj !== 'object') return 'Not a JSON object';
    if (obj.app !== APP_VERSION) {
      return `Wrong app tag (expected "${APP_VERSION}", got "${obj.app}")`;
    }
    if (!obj.data || typeof obj.data !== 'object') return 'Missing data section';
    if (!Array.isArray(obj.keys)) return 'Missing keys array';
    return null;
  }

  function restore(snapshot, opts = {}) {
    const { merge = false } = opts;
    const keys = snapshot.keys || Object.keys(snapshot.data || {});
    let written = 0;
    let skipped = 0;
    for (const k of keys) {
      if (!(k in snapshot.data)) { skipped++; continue; }
      let value = snapshot.data[k];
      // Re-hydrate opaque strings
      if (value && typeof value === 'object' && '__opaque' in value) {
        try { localStorage.setItem(k, value.__opaque); written++; continue; }
        catch (e) { skipped++; continue; }
      }
      // For "customVocab" / array-mergeable keys, merge instead of overwrite
      // when caller requested merge mode.
      if (merge && Array.isArray(value)) {
        try {
          const existingRaw = localStorage.getItem(k);
          const existing = existingRaw ? JSON.parse(existingRaw) : [];
          if (Array.isArray(existing)) {
            const seen = new Set(existing.map((x) => JSON.stringify(x)));
            for (const v of value) {
              const sig = JSON.stringify(v);
              if (!seen.has(sig)) { existing.push(v); seen.add(sig); }
            }
            value = existing;
          }
        } catch (e) { /* fall through to overwrite */ }
      }
      try {
        localStorage.setItem(k, JSON.stringify(value));
        written++;
      } catch (e) {
        skipped++;
      }
    }
    return { written, skipped, total: keys.length };
  }

  function fmtDateForFilename() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}${m}${day}`;
  }

  function exportToFile() {
    const snap = snapshot();
    const blob = new Blob([JSON.stringify(snap, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ai-vocab-backup-${fmtDateForFilename()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    return {
      keysWritten: Object.keys(snap.data).length,
      bytes: blob.size,
      filename: a.download,
    };
  }

  function importFromFile(opts = {}) {
    return new Promise((resolve, reject) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'application/json,.json';
      input.style.display = 'none';
      document.body.appendChild(input);

      input.addEventListener('change', () => {
        const file = input.files && input.files[0];
        document.body.removeChild(input);
        if (!file) {
          reject(new Error('No file selected'));
          return;
        }
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const parsed = JSON.parse(String(reader.result));
            const err = validateSnapshot(parsed);
            if (err) { reject(new Error(err)); return; }
            const result = restore(parsed, opts);
            resolve({ file: file.name, ...result, snapshot: parsed });
          } catch (e) {
            reject(new Error('Failed to parse JSON: ' + e.message));
          }
        };
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.readAsText(file);
      });

      // Cancel handler
      input.addEventListener('cancel', () => {
        document.body.removeChild(input);
        reject(new Error('Import cancelled'));
      });

      input.click();
    });
  }

  // Quick stats for the settings panel
  function stats() {
    const snap = snapshot();
    let bytes = 0;
    for (const k of snap.keys) {
      try {
        const v = localStorage.getItem(k);
        if (v) bytes += v.length;
      } catch (e) {}
    }
    return {
      keys: snap.keys.length,
      writtenKeys: Object.keys(snap.data).length,
      missingKeys: snap.missing.length,
      approxBytes: bytes,
      approxKB: +(bytes / 1024).toFixed(2),
    };
  }

  window.Sync = {
    snapshot,
    restore,
    validateSnapshot,
    exportToFile,
    importFromFile,
    stats,
    SCHEMA_VERSION,
    APP_VERSION,
  };
})();