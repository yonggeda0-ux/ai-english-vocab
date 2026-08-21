// ============================================================
// Settings — config panel (Modal) + daily notify scheduling
// ============================================================
(function () {
  'use strict';

  let _scheduledTimer = null;

  function toast(msg, kind) {
    if (typeof window.UI !== 'undefined' && typeof window.UI.toast === 'function') {
      window.UI.toast(msg, kind);
      return;
    }
    const el = document.getElementById('toast');
    if (!el) { console.log('[toast]', msg); return; }
    el.textContent = msg;
    el.classList.add('show');
    el.classList.toggle('error', kind === 'error');
    el.classList.toggle('success', kind === 'success');
    setTimeout(function () { el.classList.remove('show'); }, 2400);
  }

  function _renderPanel() {
    const cfg = Storage.load(Storage.KEYS.minimax);
    const nf = Storage.load(Storage.KEYS.notify);

    const html = '' +
      '<h3 class="settings-title">设置</h3>' +

      '<section class="settings-section">' +
        '<h4>MiniMax API</h4>' +
        '<label class="settings-row">' +
          '<span>API Key</span>' +
          '<div class="api-key-wrap">' +
            '<input type="password" id="cfgApiKey" autocomplete="off" placeholder="请填入 MiniMax API Key" value="' + escapeAttr(cfg.apiKey || '') + '">' +
            '<button type="button" id="cfgApiKeyToggle" class="ghost-btn">显示</button>' +
          '</div>' +
        '</label>' +
        '<label class="settings-row">' +
          '<span>Base URL</span>' +
          '<input type="text" id="cfgBaseUrl" value="' + escapeAttr(cfg.baseUrl || '') + '" placeholder="https://token-plan.cn-beijing.maas.aliyuncs.com/compatible-mode/v1">' +
        '</label>' +
        '<label class="settings-row">' +
          '<span>Model</span>' +
          '<input type="text" id="cfgModel" value="' + escapeAttr(cfg.model || 'qwen3.8-max') + '" placeholder="qwen3.8-max">' +
        '</label>' +
        '<div class="settings-actions">' +
          '<button type="button" id="cfgTestBtn" class="primary-btn">测试连接</button>' +
          '<button type="button" id="cfgClearBtn" class="ghost-btn">清空 API Key</button>' +
        '</div>' +
      '</section>' +

      '<section class="settings-section">' +
        '<h4>每日提醒</h4>' +
        '<label class="settings-row checkbox-row">' +
          '<input type="checkbox" id="cfgNotifyEnabled" ' + (nf.enabled ? 'checked' : '') + '>' +
          '<span>启用浏览器通知</span>' +
        '</label>' +
        '<label class="settings-row">' +
          '<span>提醒时间</span>' +
          '<input type="time" id="cfgNotifyTime" value="' + pad2(nf.hour) + ':' + pad2(nf.minute) + '">' +
        '</label>' +
        '<div class="settings-actions">' +
          '<button type="button" id="cfgNotifyTest" class="ghost-btn">立刻试弹通知</button>' +
        '</div>' +
        '<p class="settings-hint" id="cfgNotifyStatus"></p>' +
      '</section>' +

      '<section class="settings-section">' +
        '<h4>发音 / TTS</h4>' +
        '<label class="settings-row">' +
          '<span>引擎</span>' +
          '<select id="cfgTtsEngine">' +
            '<option value="web">浏览器内置 (免费, 离线)</option>' +
            '<option value="edge">Edge TTS (免费, 神经语音, 需后端)</option>' +
          '</select>' +
        '</label>' +
        // ----- Web Speech block (browser) -----
        '<div class="tts-engine-block" data-engine="web">' +
          '<label class="settings-row">' +
            '<span>语音</span>' +
            '<div class="tts-voice-row">' +
              '<select id="cfgTtsVoice"></select>' +
              '<button type="button" id="cfgTtsRefresh" class="ghost-btn" title="刷新可用语音列表">刷新</button>' +
            '</div>' +
          '</label>' +
          '<label class="settings-row">' +
            '<span>语速 <output id="cfgTtsRateOut">0.9</output></span>' +
            '<input type="range" id="cfgTtsRate" min="0.5" max="1.5" step="0.05">' +
          '</label>' +
          '<label class="settings-row">' +
            '<span>音调 <output id="cfgTtsPitchOut">1.0</output></span>' +
            '<input type="range" id="cfgTtsPitch" min="0.5" max="1.5" step="0.05">' +
          '</label>' +
          '<p class="settings-hint" id="cfgTtsHint">显示当前浏览器中所有英文语音。不同系统 / 浏览器可用的语音数量和音质不同。</p>' +
        '</div>' +
        // ----- Edge TTS block (server) -----
        '<div class="tts-engine-block" data-engine="edge">' +
          '<p class="settings-hint" style="margin-top:0;">切换下方语音后, 下方点「🔊 试听当前词」立即生效;卡片上按 <kbd>S</kbd> 也用新声音。</p>' +
          '<label class="settings-row">' +
            '<span>语音</span>' +
            '<select id="cfgTtsEdgeVoice"></select>' +
          '</label>' +
          '<label class="settings-row">' +
            '<span>语速 <output id="cfgTtsEdgeRateOut">+0%</output></span>' +
            '<input type="range" id="cfgTtsEdgeRate" min="-50" max="80" step="5">' +
          '</label>' +
          '<label class="settings-row">' +
            '<span>音调 <output id="cfgTtsEdgePitchOut">+0Hz</output></span>' +
            '<input type="range" id="cfgTtsEdgePitch" min="-30" max="30" step="2">' +
          '</label>' +
          '<p class="settings-hint" id="cfgTtsEdgeHint">Edge TTS 由微软 Azure Neural 驱动, 通过本地 Node 后端代理, 完全免费, 无需 API Key。</p>' +
        '</div>' +
        '<div class="settings-actions">' +
          '<button type="button" id="cfgTtsTestBtn" class="primary-btn">🔊 试听当前词</button>' +
        '</div>' +
      '</section>' +

      '<section class="settings-section">' +
        '<h4>数据</h4>' +
        '<div class="settings-actions">' +
          '<button type="button" id="cfgExportBtn" class="ghost-btn">导出全部 JSON</button>' +
          '<label class="ghost-btn file-btn">' +
            '导入 JSON' +
            '<input type="file" id="cfgImportFile" accept=".json,application/json" hidden>' +
          '</label>' +
          '<button type="button" id="cfgResetBtn" class="danger-btn">重置全部数据</button>' +
        '</div>' +
      '</section>' +

      '<div class="settings-close-row">' +
        '<button type="button" id="cfgCloseBtn" class="primary-btn">关闭</button>' +
      '</div>';

    return html;
  }

  function escapeAttr(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }
  function pad2(n) { n = n == null ? 0 : Number(n); return n < 10 ? '0' + n : '' + n; }

  function _saveMinimax() {
    const apiKey = (document.getElementById('cfgApiKey') || {}).value || '';
    const baseUrl = (document.getElementById('cfgBaseUrl') || {}).value || '';
    const model = (document.getElementById('cfgModel') || {}).value || 'qwen3.8-max';
    Storage.save(Storage.KEYS.minimax, { apiKey: apiKey.trim(), baseUrl: baseUrl.trim(), model: model.trim() });
  }

  function _saveNotify() {
    const enabled = !!(document.getElementById('cfgNotifyEnabled') || {}).checked;
    const timeStr = (document.getElementById('cfgNotifyTime') || {}).value || '20:00';
    const parts = timeStr.split(':');
    const hour = Math.max(0, Math.min(23, parseInt(parts[0], 10) || 20));
    const minute = Math.max(0, Math.min(59, parseInt(parts[1], 10) || 0));
    Storage.save(Storage.KEYS.notify, { enabled: enabled, hour: hour, minute: minute });
    return { enabled: enabled, hour: hour, minute: minute };
  }

  function _setNotifyStatus() {
    const el = document.getElementById('cfgNotifyStatus');
    if (!el) return;
    if (!('Notification' in window)) {
      el.textContent = '当前浏览器不支持通知。';
      return;
    }
    el.textContent = '通知权限：' + (Notification.permission === 'granted' ? '已授权' :
      Notification.permission === 'denied' ? '已拒绝（请到浏览器设置开启）' : '未请求');
  }

  function bindUI(root) {
    if (!root) return;
    if (root.__settingsBound) return;
    root.__settingsBound = true;

    root.innerHTML = _renderPanel();
    _setNotifyStatus();

    // API key show/hide toggle
    const tog = root.querySelector('#cfgApiKeyToggle');
    const kf = root.querySelector('#cfgApiKey');
    if (tog && kf) {
      tog.addEventListener('click', function () {
        if (kf.type === 'password') { kf.type = 'text'; tog.textContent = '隐藏'; }
        else { kf.type = 'password'; tog.textContent = '显示'; }
      });
    }

    // Persist on blur / change
    ['cfgApiKey', 'cfgBaseUrl', 'cfgModel'].forEach(function (id) {
      const el = root.querySelector('#' + id);
      if (el) el.addEventListener('change', _saveMinimax);
    });

    // Test connection
    const testBtn = root.querySelector('#cfgTestBtn');
    if (testBtn) {
      testBtn.addEventListener('click', async function () {
        _saveMinimax();
        testBtn.disabled = true;
        testBtn.textContent = '测试中…';
        const r = await MiniMax.testConnection();
        testBtn.disabled = false;
        testBtn.textContent = '测试连接';
        toast(r.ok ? ('✓ ' + r.message) : ('✗ ' + r.message), r.ok ? 'success' : 'error');
      });
    }

    // Clear API key
    const clearBtn = root.querySelector('#cfgClearBtn');
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        Storage.save(Storage.KEYS.minimax, { apiKey: '', baseUrl: 'https://token-plan.cn-beijing.maas.aliyuncs.com/compatible-mode/v1', model: 'qwen3.8-max' });
        const k = root.querySelector('#cfgApiKey');
        if (k) k.value = '';
        toast('已清空', 'success');
      });
    }

    // Notification enable + time
    const enabledEl = root.querySelector('#cfgNotifyEnabled');
    const timeEl = root.querySelector('#cfgNotifyTime');
    const testNotify = root.querySelector('#cfgNotifyTest');
    function commitNotify() {
      const cfg = _saveNotify();
      if (cfg.enabled) {
        if (typeof Notification !== 'undefined' && Notification.permission !== 'granted') {
          if (typeof Notification !== 'undefined' && Notification.requestPermission) {
            Notification.requestPermission().then(function (p) {
              _setNotifyStatus();
              if (p === 'granted') scheduleDailyNotify(cfg.hour, cfg.minute);
              else { _saveNotifyEnabled(false); toast('未获得通知权限，请到浏览器设置开启', 'error'); }
            });
          } else {
            toast('浏览器不支持通知', 'error');
          }
        } else {
          scheduleDailyNotify(cfg.hour, cfg.minute);
          _setNotifyStatus();
        }
      } else {
        if (_scheduledTimer) { clearTimeout(_scheduledTimer); _scheduledTimer = null; }
      }
    }
    function _saveNotifyEnabled(b) {
      const cur = Storage.load(Storage.KEYS.notify);
      cur.enabled = b;
      Storage.save(Storage.KEYS.notify, cur);
      if (enabledEl) enabledEl.checked = b;
    }
    if (enabledEl) enabledEl.addEventListener('change', commitNotify);
    if (timeEl) timeEl.addEventListener('change', commitNotify);
    if (testNotify) testNotify.addEventListener('click', function () {
      if (typeof Notification === 'undefined') { toast('浏览器不支持通知', 'error'); return; }
      if (Notification.permission !== 'granted') {
        Notification.requestPermission().then(function (p) {
          _setNotifyStatus();
          if (p === 'granted') fireNotifyNow();
          else toast('未获得通知权限', 'error');
        });
      } else { fireNotifyNow(); }
    });

    // Export / Import / Reset
    const exp = root.querySelector('#cfgExportBtn');
    if (exp) exp.addEventListener('click', function () { exportAll(); });
    const imp = root.querySelector('#cfgImportFile');
    if (imp) imp.addEventListener('change', function (e) {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = function () {
        try {
          const data = JSON.parse(String(r.result));
          importAll(data);
          toast('导入完成', 'success');
        } catch (err) { toast('导入失败：JSON 解析错误', 'error'); }
        imp.value = '';
      };
      r.readAsText(f, 'utf-8');
    });
    const rst = root.querySelector('#cfgResetBtn');
    if (rst) rst.addEventListener('click', function () {
      if (!confirm('确定要清空所有本地数据？此操作不可恢复。')) return;
      resetAll();
      toast('已重置', 'success');
      bindUI(root); // re-render
    });

    const closeBtn = root.querySelector('#cfgCloseBtn');
    if (closeBtn) closeBtn.addEventListener('click', function () {
      // window.UI.hideView is not defined in this app; the only view-switcher
      // available is the top-level showView() defined inline in the HTML.
      if (typeof window.showView === 'function') window.showView('cards');
    });

    // re-apply notify state on bind
    const nf = Storage.load(Storage.KEYS.notify);
    if (nf && nf.enabled && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      scheduleDailyNotify(nf.hour, nf.minute);
    }

    // ----- TTS voice / rate / pitch -----
    bindTtsControls(root);
  }

  function bindTtsControls(root) {
    const engineSel = root.querySelector('#cfgTtsEngine');
    if (!engineSel) return;

    // Curated Edge voice list (mirrors server.js ALLOWED_VOICES so the
    // dropdown is consistent with what the proxy will accept).
    const EDGE_VOICES = [
      // English
      { id: 'en-US-AriaNeural', label: 'Aria (en-US) · 女声 · 推荐' },
      { id: 'en-US-JennyNeural', label: 'Jenny (en-US) · 女声' },
      { id: 'en-US-GuyNeural', label: 'Guy (en-US) · 男声' },
      { id: 'en-US-DavisNeural', label: 'Davis (en-US) · 男声' },
      { id: 'en-US-AnaNeural', label: 'Ana (en-US) · 女童声' },
      { id: 'en-US-AndrewNeural', label: 'Andrew (en-US) · 男声' },
      { id: 'en-US-AvaNeural', label: 'Ava (en-US) · 女声' },
      { id: 'en-US-BrianNeural', label: 'Brian (en-US) · 男声' },
      { id: 'en-US-ChristopherNeural', label: 'Christopher (en-US) · 男声' },
      { id: 'en-US-EmmaNeural', label: 'Emma (en-US) · 女声' },
      { id: 'en-US-EricNeural', label: 'Eric (en-US) · 男声' },
      { id: 'en-US-MichelleNeural', label: 'Michelle (en-US) · 女声' },
      { id: 'en-US-RogerNeural', label: 'Roger (en-US) · 男声' },
      { id: 'en-US-SteffanNeural', label: 'Steffan (en-US) · 男声' },
      { id: 'en-GB-RyanNeural', label: 'Ryan (en-GB) · 英音男声 · 推荐' },
      { id: 'en-GB-SoniaNeural', label: 'Sonia (en-GB) · 英音女声' },
      { id: 'en-GB-LibbyNeural', label: 'Libby (en-GB) · 英音女声' },
      { id: 'en-GB-MaisieNeural', label: 'Maisie (en-GB) · 英音女童声' },
      { id: 'en-GB-ThomasNeural', label: 'Thomas (en-GB) · 英音男声' },
      { id: 'en-AU-NatashaNeural', label: 'Natasha (en-AU) · 澳音女声' },
      { id: 'en-AU-WilliamNeural', label: 'William (en-AU) · 澳音男声' },
      { id: 'en-IN-NeerjaNeural', label: 'Neerja (en-IN) · 印音女声' },
      { id: 'en-IN-PrabhatNeural', label: 'Prabhat (en-IN) · 印音男声' },
      // Chinese
      { id: 'zh-CN-XiaoxiaoNeural', label: '晓晓 (zh-CN) · 女声 · 推荐' },
      { id: 'zh-CN-YunxiNeural', label: '云希 (zh-CN) · 男声' },
      { id: 'zh-CN-YunjianNeural', label: '云健 (zh-CN) · 男声' },
      { id: 'zh-CN-XiaoyiNeural', label: '晓伊 (zh-CN) · 女声' },
      { id: 'zh-CN-YunyangNeural', label: '云扬 (zh-CN) · 男声' },
      { id: 'zh-HK-HiuMaanNeural', label: 'HiuMaan (zh-HK) · 粤语女声' },
      { id: 'zh-HK-WanLungNeural', label: 'WanLung (zh-HK) · 粤语男声' },
      { id: 'zh-TW-HsiaoChenNeural', label: 'HsiaoChen (zh-TW) · 国台女声' },
      { id: 'zh-TW-YunJheNeural', label: 'YunJhe (zh-TW) · 国台男声' },
    ];

    // Default config — merged with whatever's in storage.
    let cfg = Storage.load(Storage.KEYS.tts) || {};
    cfg = Object.assign({
      engine: 'web',
      voiceName: '',
      rate: 0.9,
      pitch: 1.0,
      edgeVoice: 'en-US-AriaNeural',
      edgeRate: '+0%',
      edgePitch: '+0Hz',
    }, cfg);

    function saveCfg() { Storage.save(Storage.KEYS.tts, cfg); }

    // ----- Web Speech controls -----
    const voiceSel = root.querySelector('#cfgTtsVoice');
    const refreshBtn = root.querySelector('#cfgTtsRefresh');
    const rateEl = root.querySelector('#cfgTtsRate');
    const rateOut = root.querySelector('#cfgTtsRateOut');
    const pitchEl = root.querySelector('#cfgTtsPitch');
    const pitchOut = root.querySelector('#cfgTtsPitchOut');
    const webHint = root.querySelector('#cfgTtsHint');

    function refreshWebVoices() {
      if (!('speechSynthesis' in window)) {
        voiceSel.innerHTML = '<option value="">(浏览器不支持 Web Speech API)</option>';
        if (webHint) webHint.textContent = '当前浏览器不支持 Web Speech API,无法自定义语音。';
        return [];
      }
      let voices = window.speechSynthesis.getVoices() || [];
      if (voices.length === 0) {
        try { window.speechSynthesis.cancel(); } catch (_) {}
        voices = window.speechSynthesis.getVoices() || [];
      }
      const en = voices.filter(function (v) { return /^en[-_]/i.test(v.lang); });
      const others = voices.filter(function (v) { return !/^en[-_]/i.test(v.lang); });
      const ordered = en.concat(others);
      voiceSel.innerHTML = '';
      const defaultOpt = document.createElement('option');
      defaultOpt.value = '';
      defaultOpt.textContent = '(系统默认)';
      voiceSel.appendChild(defaultOpt);
      ordered.forEach(function (v) {
        const opt = document.createElement('option');
        opt.value = v.name;
        opt.textContent = v.name + '  ·  ' + v.lang + (v.default ? '  · 默认' : '') + (v.localService ? '' : '  · 网络');
        if (v.name === cfg.voiceName) opt.selected = true;
        voiceSel.appendChild(opt);
      });
      if (cfg.voiceName && !ordered.some(function (v) { return v.name === cfg.voiceName; })) {
        const opt = document.createElement('option');
        opt.value = cfg.voiceName;
        opt.textContent = cfg.voiceName + '  (已不可用)';
        opt.selected = true;
        voiceSel.appendChild(opt);
      }
      if (webHint) {
        webHint.textContent = '共 ' + ordered.length + ' 个语音 (' + en.length + ' 个英文)。';
      }
      return ordered;
    }
    refreshWebVoices();
    if ('speechSynthesis' in window) {
      try { window.speechSynthesis.onvoiceschanged = function () { refreshWebVoices(); }; }
      catch (_) {}
    }
    rateEl.value = String(cfg.rate);
    rateOut.textContent = Number(cfg.rate).toFixed(2);
    pitchEl.value = String(cfg.pitch);
    pitchOut.textContent = Number(cfg.pitch).toFixed(2);

    // ----- Edge TTS controls -----
    const edgeVoiceSel = root.querySelector('#cfgTtsEdgeVoice');
    const edgeRateEl = root.querySelector('#cfgTtsEdgeRate');
    const edgeRateOut = root.querySelector('#cfgTtsEdgeRateOut');
    const edgePitchEl = root.querySelector('#cfgTtsEdgePitch');
    const edgePitchOut = root.querySelector('#cfgTtsEdgePitchOut');
    const edgeHint = root.querySelector('#cfgTtsEdgeHint');

    EDGE_VOICES.forEach(function (v) {
      const opt = document.createElement('option');
      opt.value = v.id;
      opt.textContent = v.label;
      if (v.id === cfg.edgeVoice) opt.selected = true;
      edgeVoiceSel.appendChild(opt);
    });
    edgeRateEl.value = String(parseInt(String(cfg.edgeRate).replace(/[^\d-]/g, ''), 10) || 0);
    edgeRateOut.textContent = (edgeRateEl.value >= 0 ? '+' : '') + edgeRateEl.value + '%';
    edgePitchEl.value = String(parseInt(String(cfg.edgePitch).replace(/[^\d-]/g, ''), 10) || 0);
    edgePitchOut.textContent = (edgePitchEl.value >= 0 ? '+' : '') + edgePitchEl.value + 'Hz';

    // ----- Engine visibility -----
    function applyEngineVisibility() {
      root.querySelectorAll('.tts-engine-block').forEach(function (blk) {
        blk.style.display = (blk.getAttribute('data-engine') === cfg.engine) ? '' : 'none';
      });
    }
    engineSel.value = cfg.engine || 'web';
    applyEngineVisibility();

    // ----- Commit + persist -----
    function commitWeb() {
      cfg.voiceName = voiceSel.value || '';
      cfg.rate = Number(rateEl.value) || 0.9;
      cfg.pitch = Number(pitchEl.value) || 1.0;
      rateOut.textContent = cfg.rate.toFixed(2);
      pitchOut.textContent = cfg.pitch.toFixed(2);
      saveCfg();
    }
    function commitEdge() {
      cfg.edgeVoice = edgeVoiceSel.value || 'en-US-AriaNeural';
      cfg.edgeRate = (parseInt(edgeRateEl.value, 10) >= 0 ? '+' : '') + edgeRateEl.value + '%';
      cfg.edgePitch = (parseInt(edgePitchEl.value, 10) >= 0 ? '+' : '') + edgePitchEl.value + 'Hz';
      edgeRateOut.textContent = cfg.edgeRate;
      edgePitchOut.textContent = cfg.edgePitch;
      saveCfg();
    }
    engineSel.addEventListener('change', function () {
      cfg.engine = engineSel.value === 'edge' ? 'edge' : 'web';
      applyEngineVisibility();
      saveCfg();
      toast('✓ 引擎已切到 ' + (cfg.engine === 'edge' ? 'Edge TTS (神经语音)' : '浏览器内置'), 'success');
    });
    voiceSel.addEventListener('change', commitWeb);
    rateEl.addEventListener('input', function () { rateOut.textContent = Number(rateEl.value).toFixed(2); });
    rateEl.addEventListener('change', commitWeb);
    pitchEl.addEventListener('input', function () { pitchOut.textContent = Number(pitchEl.value).toFixed(2); });
    pitchEl.addEventListener('change', commitWeb);
    edgeVoiceSel.addEventListener('change', function () {
      commitEdge();
      const opt = edgeVoiceSel.options[edgeVoiceSel.selectedIndex];
      if (opt) toast('✓ 已切到 ' + opt.textContent, 'success');
    });
    edgeRateEl.addEventListener('input', function () {
      const n = parseInt(edgeRateEl.value, 10) || 0;
      edgeRateOut.textContent = (n >= 0 ? '+' : '') + n + '%';
    });
    edgeRateEl.addEventListener('change', commitEdge);
    edgePitchEl.addEventListener('input', function () {
      const n = parseInt(edgePitchEl.value, 10) || 0;
      edgePitchOut.textContent = (n >= 0 ? '+' : '') + n + 'Hz';
    });
    edgePitchEl.addEventListener('change', commitEdge);

    if (refreshBtn) refreshBtn.addEventListener('click', function () {
      refreshWebVoices();
      toast('已刷新语音列表', 'success');
    });

    // Probe Edge TTS server once at startup; show hint if reachable.
    if (edgeHint) {
      fetch((window.__TTS_BASE__ || '') + '/api/health', { method: 'GET' }).then(function (r) {
        if (r.ok) {
          edgeHint.textContent = '✓ Edge TTS 后端已就绪 (' + location.hostname + (location.port ? ':' + location.port : '') + ')。切换引擎即可启用神经语音。';
        } else {
          edgeHint.textContent = '✗ Edge TTS 后端不可达 — 请运行: npm run server';
        }
      }).catch(function () {
        edgeHint.textContent = '✗ Edge TTS 后端不可达 — 请运行: npm run server';
      });
    }

    // ----- Test button (uses the currently selected engine) -----
    const testBtn = root.querySelector('#cfgTtsTestBtn');
    if (testBtn) testBtn.addEventListener('click', function () {
      commitWeb(); commitEdge();
      // Stop any audio that's still playing from a previous click — without
      // this, repeated clicks queue up overlapping voices and the user can't
      // shut them up.
      if (window.TTS && typeof window.TTS.stop === 'function') {
        window.TTS.stop();
      } else {
        try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (_) {}
      }
      const sample = (function () {
        const enEl = document.getElementById('enText');
        const w = enEl && enEl.textContent && enEl.textContent.trim();
        return w ? ('Hello. ' + w + '. Nice to meet you.') : 'Hello. Nice to meet you.';
      })();
      if (cfg.engine === 'edge') {
        // Defer to the global TTS facade (defined in ai-english-cards.html).
        if (window.TTS && typeof window.TTS.speakEdge === 'function') {
          // TTS.speakEdge returns a promise — wait on it so we can show
          // success/failure toasts. The fallback inside _speakEdge already
          // surfaces errors and falls back to Web Speech, so a resolved
          // promise here means at least one engine played.
          Promise.resolve(window.TTS.speakEdge(sample)).then(function () {
            // After speakEdge resolves (success or after fallback),
            // show what we ended up playing.
            var label = (edgeVoiceSel.options[edgeVoiceSel.selectedIndex] || {}).textContent || cfg.edgeVoice;
            toast('▶ ' + label, 'success');
          }).catch(function (err) {
            toast('Edge TTS 失败: ' + (err && err.message || 'unknown'), 'error');
          });
        } else {
          // Inline fallback — fetch + <audio>.
          var params = new URLSearchParams({
            text: sample,
            voice: cfg.edgeVoice,
            rate: cfg.edgeRate,
            pitch: cfg.edgePitch,
          });
          var audio = new Audio((window.__TTS_BASE__ || '') + '/api/tts?' + params.toString());
          audio.play().then(function () {
            var label = (edgeVoiceSel.options[edgeVoiceSel.selectedIndex] || {}).textContent || cfg.edgeVoice;
            toast('▶ ' + label, 'success');
          }).catch(function (err) { toast('播放失败:' + err.message, 'error'); });
        }
      } else {
        if ('speechSynthesis' in window) {
          try { window.speechSynthesis.cancel(); } catch (_) {}
          var u = new SpeechSynthesisUtterance(sample);
          var voice = (window.speechSynthesis.getVoices() || []).find(function (v) { return v.name === cfg.voiceName; });
          if (voice) u.voice = voice;
          u.lang = (voice && voice.lang) || 'en-US';
          u.rate = cfg.rate;
          u.pitch = cfg.pitch;
          window.speechSynthesis.speak(u);
          // Web Speech doesn't expose a play/error callback portably,
          // so we just confirm the request was dispatched.
          var vlabel = voice ? voice.name : '系统默认';
          toast('▶ ' + vlabel + ' (浏览器内置)', 'success');
        } else {
          toast('当前浏览器不支持语音合成', 'error');
        }
      }
    });
  }

  function fireNotifyNow() {
    if (typeof Notification === 'undefined') return;
    if (Notification.permission !== 'granted') return;
    const s = Storage.load(Storage.KEYS.streak);
    new Notification('该复习今天的 AI 词卡了 🔥', {
      body: '已连续 ' + (s.current || 0) + ' 天',
      tag: 'aivocab-daily'
    });
  }

  function scheduleDailyNotify(hour, minute) {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    if (typeof hour !== 'number' || typeof minute !== 'number') return;
    if (_scheduledTimer) { clearTimeout(_scheduledTimer); _scheduledTimer = null; }

    function arm() {
      const now = new Date();
      const next = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, minute, 0, 0);
      if (next.getTime() <= now.getTime()) next.setDate(next.getDate() + 1);
      const delay = next.getTime() - now.getTime();
      _scheduledTimer = setTimeout(function () {
        try { fireNotifyNow(); } catch (_) {}
        arm();
      }, delay);
    }
    arm();
  }

  function exportAll() {
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      data: {}
    };
    Object.keys(Storage.DEFAULTS).forEach(function (k) {
      payload.data[k] = Storage.load(k);
    });
    // also known/custom/theme/index/filter/shuffle from existing app
    payload.data.legacy = {};
    ['aivocab.known', 'aivocab.custom', 'aivocab.theme', 'aivocab.index', 'aivocab.filter', 'aivocab.shuffle'].forEach(function (k) {
      try { payload.data.legacy[k] = localStorage.getItem(k); } catch (_) {}
    });
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ai-vocab-' + Streak.todayKey() + '.json';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 100);
  }

  function importAll(payload) {
    if (!payload || !payload.data) return;
    Object.keys(Storage.DEFAULTS).forEach(function (k) {
      if (payload.data[k] != null) Storage.save(k, payload.data[k]);
    });
    if (payload.data.legacy) {
      Object.keys(payload.data.legacy).forEach(function (k) {
        try { if (payload.data.legacy[k] != null) localStorage.setItem(k, payload.data.legacy[k]); } catch (_) {}
      });
    }
  }

  function resetAll() {
    Object.keys(Storage.DEFAULTS).forEach(function (k) { Storage.reset(k); });
    ['aivocab.known', 'aivocab.custom', 'aivocab.theme', 'aivocab.index', 'aivocab.filter', 'aivocab.shuffle'].forEach(function (k) {
      try { localStorage.removeItem(k); } catch (_) {}
    });
  }

  function openModal(target) {
    const root = target || document.getElementById('view-settings');
    if (!root) return;
    bindUI(root);
  }

  window.Settings = {
    openModal: openModal,
    bindUI: bindUI,
    scheduleDailyNotify: scheduleDailyNotify,
    fireNotifyNow: fireNotifyNow,
    exportAll: exportAll,
    importAll: importAll,
    resetAll: resetAll,
    toast: toast
  };
})();
