// ============================================================
// MiniMax — API client + prompt templates
// ============================================================
(function () {
  'use strict';

  const DEFAULT_TIMEOUT_MS = 10000;

  function getConfig() {
    const cfg = Storage.load(Storage.KEYS.minimax);
    return Object.assign({ apiKey: '', baseUrl: 'https://token-plan.cn-beijing.maas.aliyuncs.com/compatible-mode/v1', model: 'qwen3.8-max' }, cfg || {});
  }

  function classifyError(status) {
    if (status === 401 || status === 403) return 'AUTH';
    if (status === 429) return 'RATE_LIMIT';
    if (status >= 400 && status < 500) return 'BAD_REQUEST';
    if (status >= 500 && status < 600) return 'SERVER';
    return 'UNKNOWN';
  }

  // Core call. Never throws; always returns {ok, data, error}.
  async function call(messages, opts) {
    opts = opts || {};
    const timeoutMs = typeof opts.timeoutMs === 'number' ? opts.timeoutMs : DEFAULT_TIMEOUT_MS;
    const temperature = typeof opts.temperature === 'number' ? opts.temperature : 0.5;
    const max_tokens = typeof opts.max_tokens === 'number' ? opts.max_tokens : undefined;
    const cfg = getConfig();

    if (!cfg.apiKey) {
      return { ok: false, error: { code: 'AUTH', message: '尚未配置 API Key' } };
    }

    const url = (cfg.baseUrl || '').replace(/\/$/, '') + '/chat/completions';
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);

    try {
      const body = { model: cfg.model, messages: messages, temperature: temperature };
      if (max_tokens !== undefined) body.max_tokens = max_tokens;
      const resp = await fetch(url, {
        method: 'POST',
        signal: ctrl.signal,
        headers: {
          'Authorization': 'Bearer ' + cfg.apiKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
      });
      clearTimeout(timer);

      if (!resp.ok) {
        const code = classifyError(resp.status);
        let body = '';
        try { body = await resp.text(); } catch (_) {}
        const friendly = {
          AUTH: '认证失败，请检查 API Key',
          RATE_LIMIT: '请求过于频繁，已触发限流',
          BAD_REQUEST: '请求参数错误',
          SERVER: '服务端错误，请稍后重试',
          UNKNOWN: '未知错误'
        }[code] || '请求失败';
        return { ok: false, error: { code: code, status: resp.status, message: friendly + '（' + code + '）', detail: body.slice(0, 200) } };
      }

      const data = await resp.json();
      return { ok: true, data: data, error: null };
    } catch (e) {
      clearTimeout(timer);
      if (e && e.name === 'AbortError') {
        return { ok: false, error: { code: 'NETWORK', message: '请求超时（' + timeoutMs + 'ms）' } };
      }
      // "Failed to fetch" (TypeError) = 网络不可达 / 断网，给出友好中文提示。
      if (e && e instanceof TypeError && /fetch/i.test(e.message || '')) {
        return { ok: false, error: { code: 'NETWORK', message: '网络错误，请检查网络连接' } };
      }
      return { ok: false, error: { code: 'NETWORK', message: (e && e.message) || '网络错误' } };
    }
  }

  // Try to extract JSON object from a string (handles ```json fences).
  function extractJson(text) {
    if (!text || typeof text !== 'string') return null;
    const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
    const candidate = fenceMatch ? fenceMatch[1] : text;
    try { return JSON.parse(candidate); } catch (_) {}
    const objMatch = text.match(/\{[\s\S]*\}/);
    if (objMatch) {
      try { return JSON.parse(objMatch[0]); } catch (_) {}
    }
    return null;
  }

  function getContent(result) {
    if (!result || !result.ok || !result.data) return '';
    try {
      return result.data.choices[0].message.content || '';
    } catch (_) {
      return '';
    }
  }

  // Public: 3 self-contained English example sentences for the given AI/ML term.
  async function generateExamples(en, style) {
    const systemPrompt =
      'You are an AI/ML engineer writing English examples for the term "' + (en || '').replace(/"/g, '\\"') + '".\n' +
      'Generate exactly 3 self-contained English example sentences in the specified style.\n' +
      '\n' +
      'CRITICAL DOMAIN CONSTRAINT: every sentence MUST place the term in a concrete AI/ML context — training, inference, fine-tuning, evaluation, deployment, prompt design, dataset prep, or model architecture. Avoid generic English that could appear in any domain.\n' +
      '\n' +
      'Style definitions:\n' +
      '- paper: academic paper style. Passive voice, third person. Prefer real method names (Adam, SGD, dropout, RLHF), dataset names (ImageNet, GLUE, SQuAD, WikiText), or architecture names (Transformer, BERT, ResNet, diffusion model). The sentence should read like it came out of an actual ML paper.\n' +
      '- blog: tech blog style. Address the reader (you/your). Concrete practical scenario (debugging a training run, deploying a model, reading a paper, picking a checkpoint). Conversational but technically precise.\n' +
      '- casual: spoken / team chat style. Short sentences, abbreviations (PR, lgtm, afk, IMO), engineer slang. Reads like a Slack message between ML engineers.\n' +
      '\n' +
      'Requirements:\n' +
      '- Each sentence <= 25 words\n' +
      '- Self-contained (no external context needed)\n' +
      '- Natural idiomatic usage of the term\n' +
      '- All 3 sentences must be clearly AI/ML-flavored (no generic sentences)\n' +
      '\n' +
      'Output strict JSON only: {"sentences": ["...", "...", "..."]}. No extra text.';

    const userPrompt = 'style = ' + (style || 'paper');

    const res = await call(
      [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      { temperature: 0.7 }
    );
    if (!res.ok) return { sentences: [], error: res.error };

    const parsed = extractJson(getContent(res));
    const sentences = (parsed && Array.isArray(parsed.sentences)) ? parsed.sentences.filter(function (s) { return typeof s === 'string' && s.trim(); }) : [];
    return { sentences: sentences, error: null };
  }

  // Public: dictionary-form general Chinese meaning for the term (used by tools/batch-translate.html).
  async function generateCnGeneral(en) {
    const systemPrompt =
      'You are a dictionary editor. Given an English term, give its Chinese meaning as found in a **general English dictionary** (NOT AI/ML-domain specific). If the term is essentially AI/ML jargon without a common dictionary meaning, output an empty string.\n' +
      'Output strict JSON: {"cn_general": "..."}. No extra text.';
    const userPrompt = (en || '').toString();

    const res = await call(
      [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      { temperature: 0.3 }
    );
    if (!res.ok) return { cn_general: '', error: res.error };
    const parsed = extractJson(getContent(res));
    const cn = parsed && typeof parsed.cn_general === 'string' ? parsed.cn_general.trim() : '';
    return { cn_general: cn, error: null };
  }

  // Public: send a minimal "reply 'ok'" prompt to test connectivity.
  async function testConnection() {
    const res = await call(
      [
        { role: 'system', content: 'You are a connectivity probe. Reply with exactly the text: ok' },
        { role: 'user', content: 'ping' }
      ],
      { temperature: 0, timeoutMs: 6000 }
    );
    if (!res.ok) return { ok: false, message: res.error.code + ': ' + res.error.message };
    const content = getContent(res).trim().toLowerCase();
    if (content.indexOf('ok') !== -1) return { ok: true, message: '连接成功' };
    return { ok: false, message: '响应异常：' + content.slice(0, 80) };
  }

  async function explainConcept(prompt, opts) {
    // Open-ended explanation (used by the concept drawer). Same endpoint as
    // generateExamples — just don't enforce JSON parsing. Returns the raw
    // assistant content as a string.
    opts = opts || {};
    const messages = [{ role: 'user', content: prompt }];
    const res = await call(messages, {
      max_tokens: opts.max_tokens || 300,
      temperature: opts.temperature != null ? opts.temperature : 0.5
    });
    if (!res.ok) return { text: '', error: res.error };
    return { text: getContent(res), error: null };
  }

  window.MiniMax = {
    call: call,
    generateExamples: generateExamples,
    generateCnGeneral: generateCnGeneral,
    explainConcept: explainConcept,
    testConnection: testConnection
  };
})();
