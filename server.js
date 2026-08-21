// ============================================================
// server.js — Express dev server + Edge TTS proxy
// ============================================================
//
// Starts on http://localhost:8765 by default. Serves the static PWA
// (ai-english-cards.html, lib/, sw.js, manifest.json) and exposes a
// single API endpoint:
//
//   GET /api/tts?text=hello&voice=en-US-AriaNeural&rate=%2B0%25&pitch=%2B0Hz
//
// The /api/tts endpoint generates speech via the `edge-tts` package,
// caches the MP3 in-process (LRU, 200 entries), and returns the audio
// bytes to the browser. This sidesteps the fact that Edge TTS requires
// signed WebSocket headers that browsers can't produce directly.
//
// Edge TTS is free (Microsoft's public Edge browser endpoint) and offers
// dozens of high-quality neural voices in many languages.
// ============================================================
'use strict';

const express = require('express');
const path = require('path');
const { EdgeTTS } = require('@andresaya/edge-tts');

const PORT = parseInt(process.env.PORT || '8765', 10);
const HOST = process.env.HOST || '0.0.0.0';
const ROOT = __dirname;

// ----- Simple LRU cache for MP3 buffers -----
class LRU {
  constructor(max) { this.max = max; this.map = new Map(); }
  get(k) {
    if (!this.map.has(k)) return undefined;
    const v = this.map.get(k);
    this.map.delete(k);
    this.map.set(k, v); // refresh
    return v;
  }
  set(k, v) {
    if (this.map.has(k)) this.map.delete(k);
    else if (this.map.size >= this.max) {
      const firstKey = this.map.keys().next().value;
      this.map.delete(firstKey);
    }
    this.map.set(k, v);
  }
  size() { return this.map.size; }
}
const cache = new LRU(200);

// ----- Voice allowlist (defense-in-depth; reject anything not on this list) -----
// A small, curated subset of the most-popular Edge TTS voices. Users see
// these names in the settings panel; the server only generates audio for
// one of them so we never relay arbitrary voice strings to Microsoft.
const ALLOWED_VOICES = new Set([
  // English (US)
  'en-US-AriaNeural', 'en-US-AnaNeural', 'en-US-AndrewNeural', 'en-US-AvaNeural',
  'en-US-BrianNeural', 'en-US-ChristopherNeural', 'en-US-EmmaNeural', 'en-US-EricNeural',
  'en-US-GuyNeural', 'en-US-JennyNeural', 'en-US-MichelleNeural', 'en-US-RogerNeural',
  'en-US-SteffanNeural',
  // English (GB)
  'en-GB-RyanNeural', 'en-GB-SoniaNeural', 'en-GB-LibbyNeural', 'en-GB-MaisieNeural',
  'en-GB-ThomasNeural',
  // English (AU / IN / IE)
  'en-AU-NatashaNeural', 'en-AU-WilliamNeural',
  'en-IN-NeerjaNeural', 'en-IN-PrabhatNeural',
  'en-IE-EmilyNeural', 'en-IE-ConnorNeural',
  // Chinese
  'zh-CN-XiaoxiaoNeural', 'zh-CN-YunxiNeural', 'zh-CN-YunjianNeural', 'zh-CN-XiaoyiNeural',
  'zh-CN-YunyangNeural', 'zh-CN-liaoning-XiaobeiNeural', 'zh-CN-shaanxi-XiaoniNeural',
  'zh-HK-HiuMaanNeural', 'zh-HK-WanLungNeural', 'zh-TW-HsiaoChenNeural', 'zh-TW-YunJheNeural',
  // Other (handy for examples)
  'ja-JP-NanamiNeural', 'ja-JP-KeitaNeural',
  'ko-KR-SunHiNeural', 'ko-KR-InJoonNeural',
  'fr-FR-DeniseNeural', 'fr-FR-HenriNeural',
  'de-DE-KatjaNeural', 'de-DE-ConradNeural',
  'es-ES-ElviraNeural', 'es-ES-AlvaroNeural',
]);

// Default to a high-quality neural voice.
const DEFAULT_VOICE = 'en-US-AriaNeural';

function sanitizeText(s) {
  if (typeof s !== 'string') return '';
  // Trim and cap length. Edge TTS has a per-request character limit
  // (around 10 minutes of audio, but we cap much lower to be polite).
  const trimmed = s.trim().slice(0, 600);
  // Strip control characters except common whitespace; reject any
  // characters that would have to be smuggled through HTTP headers.
  return trimmed.replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, ' ');
}

function parseRate(s) {
  // Edge TTS rate is a signed percentage string like "+0%", "-10%", "+25%".
  // Accept digits with optional sign and clamp to a safe range.
  if (typeof s !== 'string') return '+0%';
  const m = s.match(/^([+-]?\d{1,3})%?$/);
  if (!m) return '+0%';
  const n = Math.max(-90, Math.min(200, parseInt(m[1], 10)));
  return (n >= 0 ? '+' : '') + n + '%';
}

function parsePitch(s) {
  // Edge TTS pitch is like "+0Hz", "-5Hz", "+50Hz".
  if (typeof s !== 'string') return '+0Hz';
  const m = s.match(/^([+-]?\d{1,3})Hz?$/i);
  if (!m) return '+0Hz';
  const n = Math.max(-50, Math.min(100, parseInt(m[1], 10)));
  return (n >= 0 ? '+' : '') + n + 'Hz';
}

async function synthesize(text, voice, rate, pitch) {
  const safeText = sanitizeText(text);
  if (!safeText) throw new Error('empty text');
  const safeVoice = ALLOWED_VOICES.has(voice) ? voice : DEFAULT_VOICE;
  const safeRate = parseRate(rate);
  const safePitch = parsePitch(pitch);

  const key = safeVoice + '|' + safeRate + '|' + safePitch + '|' + safeText;
  const cached = cache.get(key);
  if (cached) return cached;

  // @andresaya/edge-tts API: synthesize() is fire-and-forget — it fills
  // tts.audio_stream (an array of MP3 chunks) and tts.getAudioInfo(). To
  // get a single Buffer we call tts.toBuffer() afterwards.
  const tts = new EdgeTTS();
  await tts.synthesize(safeText, safeVoice, {
    rate: safeRate,
    pitch: safePitch,
    volume: '+0%',
  });
  const buf = tts.toBuffer();
  if (!buf || buf.length === 0) throw new Error('empty audio buffer');
  cache.set(key, buf);
  return buf;
}

// ----- CORS allowlist (for split-origin deploy: PWA on pages.dev, TTS on onrender.com) -----
// Only the origins below may call /api/* from the browser. Everything else gets
// blocked at the preflight stage. Local dev (http://localhost:*) is always
// allowed so the existing `npm run dev` workflow keeps working.
const CORS_ALLOWED_ORIGINS = new Set([
  'http://localhost:8765',
  'http://127.0.0.1:8765',
  // Deployed static hosts calling this TTS back-end:
  'https://yonggeda0-ux.github.io',
  // 'https://ai-english-vocab.pages.dev',
  // 'https://your-custom-domain.com',
]);

function corsMiddleware(req, res, next) {
  const origin = req.headers.origin;
  if (origin && CORS_ALLOWED_ORIGINS.has(origin)) {
    res.set('Access-Control-Allow-Origin', origin);
    res.set('Vary', 'Origin');
    res.set('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.set('Access-Control-Allow-Headers', 'Content-Type');
    res.set('Access-Control-Max-Age', '86400');
  }
  if (req.method === 'OPTIONS') return res.status(204).end();
  next();
}

// ----- App -----
const app = express();
app.disable('x-powered-by');
app.use(corsMiddleware);

app.get('/api/tts', async (req, res) => {
  const text = String(req.query.text || '');
  const voice = String(req.query.voice || DEFAULT_VOICE);
  const rate = String(req.query.rate || '+0%');
  const pitch = String(req.query.pitch || '+0Hz');
  try {
    const buf = await synthesize(text, voice, rate, pitch);
    res.set({
      'Content-Type': 'audio/mpeg',
      'Content-Length': buf.length,
      'Cache-Control': 'public, max-age=3600',
      'X-Tts-Voice': ALLOWED_VOICES.has(voice) ? voice : DEFAULT_VOICE,
    });
    res.send(buf);
  } catch (err) {
    console.error('[tts] synthesis failed:', err && err.message);
    if (!res.headersSent) {
      res.status(500).json({ error: 'synthesis failed', detail: String(err && err.message || err) });
    }
  }
});

app.get('/api/tts/voices', (_req, res) => {
  res.json({
    default: DEFAULT_VOICE,
    voices: Array.from(ALLOWED_VOICES).sort(),
  });
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, cacheSize: cache.size(), port: PORT });
});

// Static files (PWA). Allow directory index off; ai-english-cards.html is
// served as the default route below.
app.use(express.static(ROOT, { index: false, extensions: ['html'] }));

app.get('/', (_req, res) => {
  res.sendFile(path.join(ROOT, 'ai-english-cards.html'));
});

// 404 fallback for unknown API paths (static files fall through to express.static)
app.use('/api', (_req, res) => res.status(404).json({ error: 'not found' }));

const server = app.listen(PORT, HOST, () => {
  console.log('[server] listening on http://' + HOST + ':' + PORT);
  console.log('[server] static root: ' + ROOT);
  console.log('[server] Edge TTS proxy: /api/tts?text=...&voice=...&rate=...&pitch=...');
  console.log('[server] voice list:    /api/tts/voices');
  console.log('[server] health:        /api/health');
  console.log('');
  console.log('Tip: open the app at http://' + HOST + ':' + PORT + '/');
});

function shutdown(sig) {
  console.log('[server] ' + sig + ' received, closing...');
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 3000).unref();
}
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));