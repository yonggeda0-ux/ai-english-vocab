// ============================================================
// Storage — localStorage abstraction with defaults & migration
// ============================================================
(function () {
  'use strict';

  const KEYS = {
    streak: 'aivocab.streak',
    contexts: 'aivocab.contexts',
    aiExamples: 'aivocab.aiExamples',
    minimax: 'aivocab.minimax',
    translationOverrides: 'aivocab.translationOverrides',
    notify: 'aivocab.notify',
    exampleZh: 'aivocab.exampleZh',
    tts: 'aivocab.tts',
  };

  const DEFAULTS = {
    'aivocab.streak': { current: 0, longest: 0, lastReviewDate: '', totalReviews: 0, history: {} },
    'aivocab.contexts': {},
    'aivocab.aiExamples': {},
    'aivocab.minimax': { apiKey: '', baseUrl: 'https://token-plan.cn-beijing.maas.aliyuncs.com/compatible-mode/v1', model: 'qwen3.8-max' },
    'aivocab.translationOverrides': {},
    'aivocab.notify': { enabled: false, hour: 20, minute: 0 },
    'aivocab.exampleZh': {},
    'aivocab.tts': { engine: 'web', voiceName: '', rate: 0.9, pitch: 1.0, edgeVoice: 'en-US-AriaNeural', edgeRate: '+0%', edgePitch: '+0Hz' },
  };

  // Deep clone default for safe return (caller cannot mutate DEFAULTS).
  function clone(v) {
    return v == null ? v : JSON.parse(JSON.stringify(v));
  }

  function load(key) {
    const def = DEFAULTS[key];
    if (def === undefined) {
      console.warn('[Storage] unknown key:', key);
      return null;
    }
    let raw;
    try { raw = localStorage.getItem(key); } catch (e) { return clone(def); }
    if (raw == null) return clone(def);
    try {
      const parsed = JSON.parse(raw);
      // Shallow merge for object defaults (covers missing fields from older versions).
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && def && typeof def === 'object') {
        return Object.assign(clone(def), parsed);
      }
      return parsed;
    } catch (e) {
      console.warn('[Storage] parse failed for', key, '- resetting to default', e);
      return clone(def);
    }
  }

  function save(key, value) {
    if (DEFAULTS[key] === undefined) {
      console.warn('[Storage] unknown key on save:', key);
      return false;
    }
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      // QuotaExceededError or other failure
      console.warn('[Storage] save failed for', key, e);
      return false;
    }
  }

  function reset(key) {
    if (DEFAULTS[key] === undefined) return false;
    try { localStorage.removeItem(key); } catch (e) {}
    return true;
  }

  // Ensure a vocab entry has all the optional fields the new UI may rely on.
  function ensureWordShape(w) {
    if (!w || typeof w !== 'object') return w;
    if (!('cn_general' in w)) w.cn_general = '';
    if (!('contexts' in w)) w.contexts = [];
    if (!('ai_examples' in w)) w.ai_examples = [];
    return w;
  }

  window.Storage = { KEYS, DEFAULTS, load, save, reset, ensureWordShape };
})();
