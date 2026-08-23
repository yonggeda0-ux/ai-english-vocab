// Simulate Xiaomi kernel: Chromium 135 UA + NO speechSynthesis API.
// Loads the LIVE GitHub Pages app and verifies:
//  1. No uncaught page errors (the old crash at render(): speechSynthesis.cancel)
//  2. Page-turn buttons actually change the card
//  3. Speaking sends a request to the Render TTS backend (auto-upgrade to edge)
// Usage: node tools/simulate-xiaomi.js [mode]  where mode = "delete" (default, 'in' false) | "undefined"
const { chromium } = require('playwright');

(async () => {
  const mode = (process.argv[2] || 'delete');
  const browser = await chromium.launch();
  const ctx = await browser.newContext({
    userAgent:
      'Mozilla/5.0 (Linux; Android 15; 2407FRK8EC Build/AKQ3.240816.005; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/135.0.7049.79 Mobile Safari/537.36 MiuiBrowser/18.8.1',
    viewport: { width: 393, height: 851 },
    hasTouch: true,
    isMobile: true,
  });

  // Kill the Web Speech API to mimic the Xiaomi kernel (two variants)
  await ctx.addInitScript((m) => {
    if (m === 'delete') {
      try { delete window.speechSynthesis; } catch (_) {}
      // 'speechSynthesis' in window -> false (real Xiaomi case per diag banner)
    } else {
      Object.defineProperty(window, 'speechSynthesis', { value: undefined, configurable: true });
      // 'in' -> true but value undefined (quirky kernels)
    }
  }, mode);

  const page = await ctx.newPage();
  const errors = [];
  const ttsRequests = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('request', (req) => {
    if (req.url().includes('/api/tts')) ttsRequests.push(req.url());
  });

  const url = 'https://yonggeda0-ux.github.io/ai-english-vocab/ai-english-cards.html';
  console.log('LOAD', url);
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForSelector('#enText', { timeout: 30000 });
  await page.waitForTimeout(1500);

  const t1 = await page.textContent('#enText');
  console.log('INITIAL CARD:', JSON.stringify(t1 && t1.trim().slice(0, 40)));

  // Click "next card" twice
  for (let i = 0; i < 2; i++) {
    await page.click('#nextBtn');
    await page.waitForTimeout(400);
  }
  const t2 = await page.textContent('#enText');
  console.log('AFTER NEXT x2:', JSON.stringify(t2 && t2.trim().slice(0, 40)));
  console.log('PAGE TURN OK:', t1 !== t2);

  // Click the speaker to trigger speech
  const spk = page.locator('.speaker-icon, #speakBtn, [onclick*="speakWord"]').first();
  if (await spk.count()) {
    await spk.click().catch(() => {});
    await page.waitForTimeout(2500);
  } else {
    // fallback: call TTS directly
    await page.evaluate(() => { try { window.TTS.speak('hello'); } catch (e) { console.log('TTS.speak threw: ' + e.message); } });
    await page.waitForTimeout(2500);
  }
  // Also exercise speakWord directly (the real card-tap path) if it exists
  try {
    await page.evaluate(() => { if (typeof speakWord === 'function') speakWord(); });
    await page.waitForTimeout(2500);
  } catch (e) {
    console.log('speakWord direct call issue:', e.message);
  }
  console.log('TTS REQUESTS TO RENDER:', ttsRequests.length);
  if (ttsRequests.length) console.log('SAMPLE:', ttsRequests[0].slice(0, 120));

  const diag = await page.evaluate(() => {
    const b = document.getElementById('__diag__');
    return b ? b.textContent : '(no banner)';
  });
  console.log('DIAG BANNER:', diag ? diag.replace(/\n/g, ' | ').slice(0, 300) : '');

  console.log('JS ERRORS:', errors.length ? JSON.stringify(errors, null, 1) : 'NONE ✓');
  await browser.close();
})().catch((e) => { console.error('SCRIPT FAIL:', e.message); process.exit(1); });
