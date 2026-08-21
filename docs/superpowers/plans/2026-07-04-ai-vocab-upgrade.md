# AI 英语词卡升级 — 实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 实施 [spec](../specs/2026-07-04-ai-vocab-upgrade-design.md) 中的全部内容：双释义词条、每日打卡节奏、句子挖词与概念挂载、MiniMax 生成 AI 例句。

**Architecture:** 保持 vanilla JS 单页 PWA；新增模块化 `lib/*.js`，按职责拆分（storage / minimax / streak / contexts / mining / settings）；一次性工具放 `tools/`，不打包进产线；cards / nav / modal 改动塞进 `ai-english-cards.html` 的 inline `<script>`，不动 `app.js` 主体。

**Tech Stack:** HTML / CSS / Vanilla JS（已存在）；localStorage（持久层）；Service Worker（缓存）；Fetch + AbortController（MiniMax API）。

**Spec 引用：** 所有数据模型 / prompt / UI 文案 / 验证清单以 spec 为准，本计划不再重复。

---

## 文件结构

新增：
- `lib/storage.js` — localStorage 抽象 + 缺字段迁移
- `lib/minimax.js` — MiniMax API 客户端 + prompt 模板
- `lib/streak.js` — 打卡逻辑 + 一年热力图渲染
- `lib/contexts.js` — context CRUD（含序列化、截断）
- `lib/mining.js` — 文本分析、高亮、多选、保存
- `lib/settings.js` — 设置面板 UI 与持久化
- `tools/batch-translate.html` — 一次性翻译工具（不进产线）

修改：
- `ai-english-cards.html` — nav / 视图容器 / 卡片 UI / 多个 modal / include 新 `<script>`
- `vocab-data.js` — 手工精校 ~50 核心词的 `cn_general`
- `sw.js` — 缓存新 lib 文件 + 升级 cache 版本号

不动：app.js、pronunciations.js、hero-paper.jpg、.backup/、vocab-sources/、manifest.json。

---

## 任务顺序与依赖

按依赖排序：1 → 2 → 3 → 4 → 5 → 6 → 7 → 8 → 9 → 10 → 11。每个任务完成后做最小验证再进下一个。

---

### Task 1: `lib/storage.js` — storage 抽象 + 数据迁移

**Files:** Create `lib/storage.js`

接口：
```js
window.Storage = (function () {
  const KEYS = {
    streak: 'aivocab.streak',
    contexts: 'aivocab.contexts',
    aiExamples: 'aivocab.aiExamples',
    minimax: 'aivocab.minimax',
    translationOverrides: 'aivocab.translationOverrides',
    notify: 'aivocab.notify',
  };
  const DEFAULTS = {
    streak: { current: 0, longest: 0, lastReviewDate: '', totalReviews: 0, history: {} },
    contexts: {},
    aiExamples: {},
    minimax: { apiKey: '', baseUrl: 'https://api.minimaxi.com/v1', model: 'MiniMax-M3' },
    translationOverrides: {},
    notify: { enabled: false, hour: 20, minute: 0 },
  };
  function load(key) { /* JSON.parse + DEFAULTS 兜底 */ }
  function save(key, value) { /* try/catch */ }
  return { load, save, KEYS };
})();
```

**Smoke test（手动）:** 临时 `test-storage.html` 浏览器跑：调 `Storage.load(KEYS.streak)` 验证返回默认值；调 `save` 再 `load` 验证回写。不写自动化测试。

---

### Task 2: 手工精校 ~50 核心词 `cn_general`

**Files:** Modify `vocab-data.js`

把 ~50 个最高频 AI 词的 `cn_general` 写好。选词原则（按 category 取最常用的）：

- ai-ecosystem：API endpoint、Rate limit、API key、Webhook、SDK、REST API、Vector database、Latency、Throughput、Scalability、Availability、Bias、Alignment、Guardrails
- chat-tools：prompt、response、temperature、context window、token limit、max tokens、top-p、streaming、timeout、retry、fallback、regenerate、attachment、tooltip、subscription、usage stats、billing
- core-ml-terms：LLM、Transformer、Fine-tuning、RLHF、Embedding、Perplexity、BLEU、ROUGE、Quantization、Distillation、RAG、Chain-of-Thought、Hallucination、Few-shot Learning、Zero-shot Learning、Prompt Engineering、Agent、Multi-modal
- dev-tools：code completion、ghost text、tokenizer、checkpoint、accelerator、notebook、environment variable
- media-tools：seed、aspect ratio、CFG scale、batch size、LoRA、negative prompt、upscale

每个加 `cn_general` 字段，举例：
```js
{"en": "prompt", "cn": "提示词（LLM 输入指令）", "cn_general": "提示；提示词；促使", "example": "...", "category": "chat-tools"}
```

没在 ~50 名单里的词暂时不补 `cn_general`，后续靠 `batch-translate.html` 一键补。

**Smoke test:** 浏览 `vocab-data.js` 确认 ~50 个核心词都有 `cn_general` 字段；不需要 AI 领域释义校核，因为这是「对比用通用义」，按词典义即可。

---

### Task 3: `lib/minimax.js` — API 客户端 + prompt

**Files:** Create `lib/minimax.js`

接口（spec 5.1）：
```js
window.MiniMax = (function () {
  function getConfig() { return Storage.load(Storage.KEYS.minimax); }
  async function call(messages, opts) { /* 10s timeout, error classify, no apiKey log */ }
  async function generateExamples(en, style) { /* 返回 string[] */ }
  async function generateCnGeneral(en) { /* 返回 string */ }
  async function testConnection() { /* 发 minimal prompt，期望 'ok' */ }
  return { call, generateExamples, generateCnGeneral, testConnection };
})();
```

实现要点：
- `call(messages, { temperature=0.5, timeoutMs=10000 })`：
  - `AbortController` + `setTimeout` 做超时
  - `fetch(baseUrl + '/text/chatcompletion_v2', POST, headers, body)`
  - 错误分类：NETWORK / AUTH(401) / RATE_LIMIT(429) / BAD_REQUEST(400) / SERVER(5xx) / UNKNOWN
  - 返回 `{ ok, data, error }`；永不 throw 给上层
  - 不要 console.log apiKey 或 messages 内容
- prompt 模板直接复制 spec 5.2 的 system + user 模板
- JSON 解析失败时降级：generateExamples → []，generateCnGeneral → ''

**Smoke test:** 临时 `test-minimax.html`，填占位 Key，调 testConnection / generateExamples 跑通流程（可 mock fetch）。

---

### Task 4: `lib/streak.js` — 打卡 + 热力图

**Files:** Create `lib/streak.js`

接口：
```js
window.Streak = (function () {
  function recordReview(now = new Date()) { /* +1 update streak/history/longest */ }
  function getStats() { /* current, longest, todayCount, thisWeek, totalReviews, history */ }
  function renderHeatmap(container, history) { /* 53周 Grid，5档颜色，hover 显示 */ }
  function todayKey(d = new Date()) { /* YYYY-MM-DD */ }
  return { recordReview, getStats, renderHeatmap, todayKey };
})();
```

实现要点：
- `recordReview(now)` 跨日判断 spec 2.7
- `renderHeatmap` 用纯 DOM，CSS Grid 7 行 × 53 列，cell 用 div + class，hover tooltip 显示日期+计数
- 5档颜色：0 / 1-2 / 3-5 / 6-10 / 11+

**Smoke test:** 临时 `test-streak.html`，mock storage，模拟跨天 + 漏天，断言 current/longest 计算正确。

---

### Task 5: `lib/contexts.js` — context CRUD

**Files:** Create `lib/contexts.js`

接口：
```js
window.Contexts = (function () {
  const MAX_PER_WORD = 50;
  function wordKey(en) { return (en || '').toLowerCase(); }
  function list(wordEn) { /* Context[] */ }
  function add(wordEn, ctx) { /* 截断到 50，存 */ }
  function remove(wordEn, id) { /* filter id，存 */ }
  return { wordKey, list, add, remove, MAX_PER_WORD };
})();
```

**Smoke test:** 临时 `test-contexts.html`，跑 add/list/remove 验证序列。

---

### Task 6: `lib/mining.js` — 句子挖词

**Files:** Create `lib/mining.js`

接口：
```js
window.Mining = (function () {
  function analyze(text, vocab) { /* 返回 [{ word, idx, length }, ...]，长度倒序防 substring 误匹配 */ }
  function extractSnippet(text, idx, length) { /* 抽取完整句子（.!?，含中英文标点） */ }
  return { analyze, extractSnippet };
})();
```

**Smoke test:** 临时 `test-mining.html`，验证 analyze 与 snippet 提取正确。

---

### Task 7: `lib/settings.js` — 设置面板 UI + Notification 调度

**Files:** Create `lib/settings.js`

接口：
```js
window.Settings = (function () {
  function openModal() { /* 渲染面板，绑事件 */ }
  function closeModal() { /* 关闭 */ }
  function bindUI(modalRoot) { /* input/button → Storage / MiniMax.testConnection */ }
  function scheduleDailyNotify(hour, minute) { /* setTimeout → new Notification → 链式调度 */ }
  return { openModal, closeModal, bindUI, scheduleDailyNotify };
})();
```

UI 文案按 spec 4.6。

Notification：
```js
function scheduleDailyNotify(hour, minute) {
  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, minute, 0);
  if (next <= now) next.setDate(next.getDate() + 1);
  setTimeout(() => {
    if (Notification.permission === 'granted') {
      const s = Storage.load(Storage.KEYS.streak);
      new Notification('该复习今天的 AI 词卡了 🔥', { body: '已连续 ' + s.current + ' 天' });
    }
    scheduleDailyNotify(hour, minute);
  }, next - now);
}
```

**Smoke test:** 临时 `test-settings.html`，验证 DOM 结构 + Storage 写入。

---

### Task 8: 修改 `ai-english-cards.html` — 接 lib、UI、modal

**Files:** Modify `ai-english-cards.html`

步骤：
1. 在所有 inline `<script>` 之前 include 新 lib（顺序：storage → minimax → streak → contexts → mining → settings）
2. Header 加三个 icon（挖词 / 统计 / 设置）+ 连击徽章 + 今日数字
3. 卡片正面：cn 下方加 `<div class="cn-general" hidden>` 对比行，点击折叠
4. 卡片背面：example 下方加 AI 例句 chip + 「换一批」；再下加 Contexts 列表 + 「+ 添加」按钮
5. 卡片内 onCardChange → `Streak.recordReview()`（区别于 markKnownBtn 单独行为）
6. 加视图容器：#view-mining / #view-stats / #view-settings（默认隐藏）
7. 加 modal：#addContextModal / #editContextModal
8. 绑事件：nav 切视图；初始化时调对应模块
9. 暗色主题对新元素的支持（CSS 复用现有变量）

保持现有 inline `<script>` 风格，vanilla DOM 操作；不重写已有翻卡逻辑。

**Smoke test:** 起 Python http.server 打开页面，挨个点 nav；点卡片正反面对比行；点 AI 例句；点高亮词看不报错。

---

### Task 9: 修改 `sw.js` — 缓存新 lib 文件

**Files:** Modify `sw.js`

改动：
- 升级 cache 名，例如 `aivocab-v2-...` 强制刷新
- precache 列表加入 6 个新 lib 文件

不缓存 api.minimaxi.com。

**Smoke test:** DevTools → Service Workers → Update；刷新 console 无报错。

---

### Task 10: `tools/batch-translate.html` — 一次性翻译工具

**Files:** Create `tools/batch-translate.html`

功能（spec 5.3）：
- 顶部读 `vocab-data.js`
- 列缺 `cn_general` 的词 + 「开始批量翻译」按钮
- 进度条 + 每批 10 个 + 指数退避重试 3 次
- 用户填 API Key + baseUrl + model
- 完成后下载 `vocab-data.general.js`

**此文件不进 PWA 缓存**，不进产线 nav。

**Smoke test:** 用户自己跑（生产前唯一需要真 API 的步骤）。

---

### Task 11: 端到端验证（spec 8）

按 spec 第 8 节 18 条验证清单逐条过。起 `python -m http.server 8765`（已批准 prefix），浏览器打开 `http://127.0.0.1:8765/ai-english-cards.html`，每条勾选。

不通过项回到对应 Task 修。

---

## 风险与回退

| 风险 | 应对 |
|---|---|
| 现有 inline `<script>` 顺序敏感 | 在所有 inline `<script>` 之前 include 新 lib；不重写已有逻辑 |
| localStorage 容量 | AI 例句每词每 style 至多 3 条；contexts 每词 50 上限 |
| 浏览器通知被拒 | 状态保存 enabled=false，「重试授权」按钮 |
| Service Worker 老缓存 | 升级 cache 名 |
| 单次 git 提交太多 | sandbox 无法 commit，用户本地分批 |

## 交付清单

完成后产物：
- 新增：`lib/storage.js`, `lib/minimax.js`, `lib/streak.js`, `lib/contexts.js`, `lib/mining.js`, `lib/settings.js`, `tools/batch-translate.html`
- 修改：`ai-english-cards.html`, `vocab-data.js`, `sw.js`
- 文档：`docs/superpowers/specs/2026-07-04-ai-vocab-upgrade-design.md`（已完成）, `docs/superpowers/plans/2026-07-04-ai-vocab-upgrade.md`（本文档）
- spec 第 8 节 18 条验证清单全过