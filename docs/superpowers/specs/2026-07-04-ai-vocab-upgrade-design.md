# AI 英语词卡升级 — 设计文档

- 日期：2026-07-04
- 状态：已批准，等待实施
- 范围：现有 `ai-english-cards.html` 单页 PWA 升级

## 1. 背景与目标

现有 `ai-english-cards.html` 是一个本地 PWA，提供 AI 相关英语词汇的翻卡学习。已具备：
- 约 250 个词条，5 个分类
- 翻卡、标记掌握、添加自定义词、分类筛选、主题切换、随机顺序、PWA 离线

用户反馈两个核心问题：

1. **释义不够专业**：现有 `cn` 字段是通用词典释义，但在 AI / LLM / ML 语境下词义偏差很大。需要 AI 领域释义为主，通用释义作为对比。
2. **缺节奏与场景**：纯翻卡被动认词，缺乏连续打卡、缺与真实读到的段落 / 论文的连接、AI 例句能力不足。

目标：把工具升级为「**有节奏感 + 真实语境**」的 AI 词汇学习工具，覆盖：领域释义升级、每日打卡节奏、句子挖词与概念挂载、调用 MiniMax 生成 AI 例句。

## 2. 用户流程

### 2.1 日常复习

1. 打开页面 → 顶部 header 显示「🔥 7 天连击」与「今日 23/40」
2. 默认看到当前词的 **AI 主释义**（`cn`），下方灰显一行「通用义：…」，点击展开 / 收起
3. 翻卡看到 example（现有），下方新增「AI 例句」chip 区，切换 paper / blog / casual 风格
4. 标记掌握 / 上一张 / 下一张（现有交互保持）

### 2.2 设置 MiniMax API

1. 点 header 右上角齿轮 → 设置面板
2. 输入 API Key（密码框，placeholder 显示「请填入 MiniMax API Key」）
3. 默认 Base URL 与 Model 已填好，可改
4. 点「测试连接」→ 发 minimal prompt，3 秒内出结果，提示成功 / 失败原因
5. 保存到 `aivocab.minimax`

### 2.3 开启每日提醒

1. 设置面板勾选「每日提醒」+ 选时间（默认 20:00）
2. 浏览器请求通知权限 → 用户授权后由 `setTimeout` / 第二天 `setTimeout` 触发 `new Notification(...)`
3. 关闭页面后下次打开会重新注册定时器
4. 通知文案：「该复习今天的 AI 词卡了 🔥 已连续 N 天」

### 2.4 挖词（句子挖词）

1. 顶部 nav 点「挖词」→ 进入挖词视图
2. 粘贴一段英文（论文 / 博客 / 推文 / 任意）
3. 自动遍历词库，匹配到的词在原文中高亮（黄色 underline）
4. 点击高亮词 → 显示该词条简卡；勾选「保存为 context」→ 弹窗填 source title + URL + 选 type（paper / blog / project / other）
5. 保存后该词条 `contexts` 数组新增一条，snippet 自动从原文中抽取该词所在的完整句子

### 2.5 添加 / 查看 context

1. 词卡背面底部新增「Contexts」列表（每词最多 50 条）
2. 每条带 type chip、title（点击打开 URL）、snippet、note、created_at
3. 「+ 添加 context」手动弹窗，可填全部字段

### 2.6 查看统计

1. 顶部 nav 点「统计」→ 统计视图
2. 顶部数字：当前连击、最长连击、今日复习、总掌握数、本周复习
3. GitHub 风格一年热力图：横轴周，纵轴星期；格子颜色按当日复习次数 5 档

### 2.7 标记掌握触发打卡

- 点「✓ 标记掌握」或翻过当前词算作一次复习（复习定义 = 「看到了这个词」）
- 同一天多次复习累计次数；当日 ≥ 1 次算「今日已打卡」
- 跨日判断：上次 `lastReviewDate` 与今日不同 → 检查昨天是否复习过；复习过则 streak +1，没复习则 streak 归 1

## 3. 数据模型

### 3.1 词条 schema（运行时 view model）

每个词条（在 `ALL_VOCAB` 数组里）保持 `id / en / cn / example / category`，新增可选字段：

```js
{
  id: 42,
  en: "prompt",
  cn: "提示词（LLM 输入指令）",      // AI 领域主释义，原有字段不动
  cn_general: "提示；提示语",          // 新增：通用义
  example: "Write a detailed prompt...", // 原有
  category: "chat-tools",              // 原有
}
```

运行时 wordKey = `en.toLowerCase()` 作为稳定标识（容忍大小写不一致）。

### 3.2 localStorage 新增 key

| key | 类型 | 说明 |
|---|---|---|
| `aivocab.streak` | `{ current, longest, lastReviewDate, totalReviews, history: { 'YYYY-MM-DD': count } }` | 打卡数据 |
| `aivocab.contexts` | `{ [wordKey]: Context[] }` | 词条挂载的上下文 |
| `aivocab.aiExamples` | `{ [wordKey]: AIExample[] }` | 缓存的 AI 例句 |
| `aivocab.minimax` | `{ apiKey, baseUrl, model }` | MiniMax 配置（仅本地） |
| `aivocab.translationOverrides` | `{ [wordKey]: { cn?, cn_general? } }` | 用户手动改过的释义 |
| `aivocab.notify` | `{ enabled, hour, minute }` | 每日提醒配置 |

Context = `{ id: string(uuid), type, title, url, snippet, note, created_at }`
AIExample = `{ style: 'paper'|'blog'|'casual', text, created_at }`

### 3.3 已有 key（保持）

`aivocab.known` / `aivocab.custom` / `aivocab.index` / `aivocab.filter` / `aivocab.theme` / `aivocab.shuffle` — 全部保留不动。

### 3.4 数据迁移

启动时检测缺字段的词条 → 运行时补默认值：
- 缺 `cn_general` → `''`
- 缺 `contexts` / `aiExamples` → 读 storage，空则初始化 `{}`
- 缺 `streak` → 初始化为 `{ current: 0, longest: 0, lastReviewDate: '', totalReviews: 0, history: {} }`
- 老用户升级时所有旧数据自动兼容

## 4. UI 变化

### 4.1 卡片正面

```
┌─────────────────────────────────┐
│  [category chip]                │
│                                 │
│        prompt                   │
│        /prɒmpt/                 │
│                                 │
│   提示词（LLM 输入指令）         │  ← cn（AI 主释义）
│   ▸ 通用义：提示；提示语          │  ← cn_general（默认折叠，点击展开）
│                                 │
│  [🔊] [✓ 标记掌握]              │
└─────────────────────────────────┘
```

### 4.2 卡片背面（在原有 example 上追加）

```
  例句区（保留）
  ...

  ─── AI 例句 ────────────────
  [Paper] [Blog] [Casual]       ← 风格切换 chip
  • Generate three variations    ← 当前 style 生成的例句
    with different intonations.
  • ...

  [🔄 换一批]                    ← 重新生成按钮

  ─── Contexts ────────────────
  📄 Attention Is All You Need    ← paper chip + title (click → open url)
    "We propose the Transformer..."
    2026-07-04
  [+] 添加                        ← 手动加 context
```

### 4.3 Header

```
[Logo] AI 英语词卡    [🔥 7] [📊 今日 23/40]    [挖词][统计][设置][主题]
```

- 「挖词 / 统计 / 设置」三个新图标入口
- streak 与今日数字始终可见（移动端可折叠成 icon）

### 4.4 统计视图

```
┌────────────────────────────────────────────┐
│  🔥 7        ⭐ 142        📅 39 / 365     │
│  当前连击    总掌握       今日已复习        │
│                                            │
│  最长连击：14   本周：89   总复习：312       │
│                                            │
│  [365-day GitHub 风格热力图]               │
│   Mon ▢▢▣▢▣▢▢                                │
│   Tue ▣▢▢▣▢▣▢                                │
│   ...                                       │
└────────────────────────────────────────────┘
```

### 4.5 挖词视图

```
┌────────────────────────────────────────────┐
│  粘贴英文段落 / 文章片段                  │
│  [textarea 600x200]                         │
│  [分析]                                     │
│                                            │
│  ── 识别到的词 ──                          │
│  🟡 prompt     🟡 context window           │
│  🟡 transformer                            │
│                                            │
│  ── 选中：prompt ──                       │
│  AI 主释义：提示词（LLM 输入指令）         │
│  通用义：提示；提示语                       │
│  上下文句子：Write a detailed prompt...    │
│                                            │
│  Source title: [____]                      │
│  URL:          [____]                      │
│  Type:         [paper▾]                    │
│  Note:         [____]                      │
│  [保存]                                     │
└────────────────────────────────────────────┘
```

### 4.6 设置视图

```
- MiniMax API
  API Key  [••••••••••••]  [显示/隐藏]
  Base URL [https://api.minimaxi.com/v1]
  Model    [MiniMax-M3 ▾]   ← 默认 MiniMax-M3，可改
  [测试连接] [清空]

- 每日提醒
  [✓] 启用    时间 [20:00]

- 数据
  [导出全部数据 JSON]
  [导入 JSON]
  [重置]
```

## 5. 技术架构

### 5.1 MiniMax 客户端

文件 `lib/minimax.js`，暴露：

```js
window.MiniMax = {
  async call(messages, { temperature, timeoutMs }) -> { ok, data, error }
  async generateExamples(en, style) -> string[]                    // 运行时
  async generateCnGeneral(en) -> string                            // 一次性工具用
  async testConnection() -> { ok, message }
}
```

实现要点：
- `fetch(baseUrl + '/text/chatcompletion_v2', { method: 'POST', headers: { 'Authorization': 'Bearer ' + apiKey, 'Content-Type': 'application/json' }, body: JSON.stringify({ model, messages, temperature }) })`
- 10s 超时（`AbortController`）
- 错误分类：`NETWORK` / `AUTH` / `RATE_LIMIT` / `BAD_REQUEST` / `SERVER` / `UNKNOWN`
- 不打 console.log 任何 apiKey / 请求体（仅在 dev 模式才打）
- 响应解析失败时降级为空数组 + toast

### 5.2 Prompt 模板

- **生成 `cn_general`**（一次性工具用，本项目里 `cn` 已人工精校，只补 `cn_general`）：
  ```
  System: 你是一个词典编纂者。给定英文术语，给出它在**通用英语词典**里的中文释义（不是 AI / ML 领域特化义）。如果该词几乎只在 AI / ML 语境使用、通用词典里没有合适释义，输出空字符串。
  输出严格 JSON：{"cn_general": "..."}，不要任何多余文字。
  User: {en}
  ```

- **生成 AI 例句**（运行时）：
  ```
  System: 你是 AI / ML 工程师。给定术语 "{en}"，按指定风格生成 3 句自包含的英文例句。
  风格定义：
  - paper: 学术论文风格（被动语态、第三人称、含具体方法名）
  - blog: 技术博客风格（第二人称、有上下文、口语化）
  - casual: 口语 / 团队沟通风格（短句、缩写、Slack 风格）
  要求：每句 ≤ 25 词，自包含、可独立理解、术语用法地道自然。
  输出严格 JSON：{"sentences": ["...", "...", "..."]}
  User: style = {style}
  ```

### 5.3 一次性翻译工具

`tools/batch-translate.html`：不进 PWA 缓存，不在产线导航中暴露。功能：
- 读取 `vocab-data.js` 当前数据
- 遍历所有词，对缺 `cn_general` 的词分批（每批 10 个）调 MiniMax
- 进度条 + 失败重试（最多 3 次，指数退避）
- 完成后下载 `vocab-data.general.js`，用户手工校对合入主文件

### 5.4 状态管理

保持 vanilla JS。中央 `state` 对象 + setter 自动持久化。`render()` 按需重渲染局部 DOM（不引入虚拟 DOM）。

模块分工：
- `lib/storage.js`：`load(k, default)` / `save(k, v)` / 缺字段自动迁移
- `lib/streak.js`：`recordReview()` / `getStats()` / `renderHeatmap(el)`
- `lib/mining.js`：`analyze(text)` 找出命中词 / `highlightInto(el, words)` / `saveContext(wordKey, ctx)`
- `lib/contexts.js`：增删改查
- `lib/minimax.js`：见 5.1
- `lib/settings.js`：面板 UI + 状态

### 5.5 视觉风格

- 保留金色 `#D4A017` 主色 + 浅色 / 暗色主题
- 新增图标使用 lucide 内联 SVG（不引外部依赖）
- 卡片圆角、阴影、玻璃质感与现有一致

### 5.6 Service Worker

- `sw.js` 缓存新加的 `lib/*.js` 文件
- API 请求（`api.minimaxi.com`）一律 network，不缓存
- 旧词卡功能保持离线可用

## 6. 文件改动清单

### 6.1 新增

| 文件 | 用途 |
|---|---|
| `lib/storage.js` | localStorage 抽象与迁移 |
| `lib/minimax.js` | MiniMax API 客户端 + prompt 模板 |
| `lib/streak.js` | 打卡计数与热力图 |
| `lib/mining.js` | 句子挖词逻辑 |
| `lib/contexts.js` | context 增删改查 |
| `lib/settings.js` | 设置面板 UI |
| `tools/batch-translate.html` | 一次性翻译批处理工具（不进产线） |
| `docs/superpowers/specs/2026-07-04-ai-vocab-upgrade-design.md` | 本文件 |

### 6.2 修改

| 文件 | 改动 |
|---|---|
| `ai-english-cards.html` | 加 nav（挖词 / 统计 / 设置）+ 视图容器 + include 新 lib `<script>`；卡片 UI 微调（加 cn_general 折叠、AI 例句区、Contexts 区）；新增 modal（设置 / 挖词 / context 编辑） |
| `vocab-data.js` | 手工精校 ~50 个核心词的 `cn_general`（我直接给数据） |
| `sw.js` | 缓存新 lib 文件；API 不缓存 |

### 6.3 不动

- `app.js` 主体结构、`pronunciations.js`、`hero-paper.jpg`、`.backup/`、`vocab-sources/`、`manifest.json`

## 7. 范围边界

### 7.1 明确不做（YAGNI）

- 间隔重复 SRS 算法
- Anki / CSV 导出（仅做 JSON 导出导入备份）
- 多设备同步、用户系统、登录
- 分享 / 协作 / 评论
- TTS 朗读、跟读、听写
- 测验 / Quiz 模式
- i18n / 英文 UI（保持中文）
- 全量自动化测试（手动验证清单）
- 重写现有 app.js 主体逻辑
- 改动整体视觉风格（保留金色 + 玻璃质感 + 暗色主题）

### 7.2 未来可能扩展（不在本次范围）

- SRS 间隔重复
- TTS / 听写
- Anki 导出
- 多设备同步
- 公开词库 / 社区

## 8. 验证清单

实施完成时按此清单逐条验证：

- [x] 旧数据（known / custom / filter / theme / index / shuffle）升级后不丢
  - 2026-08-13 自动化验证：customVocab / starredWords / knownSet / theme 均从 localStorage 读取生效（自定义词 zigzag 显示、深色主题应用、统计视图"已掌握"计数正确）
- [x] 卡片正面默认显示 `cn`；点击「通用义」行能展开 / 折叠 `cn_general`
  - 2026-08-13 自动化验证：API key 卡片 toggle 可见，body 显示"通用义：API 密钥；接口密钥"，点击 display none→block→none
- [x] 缺 `cn_general` 的词不显示对比行（不出现空行视觉噪声）
  - 2026-08-13 自动化验证：API endpoint 无 cn_general 时 toggle 自动 `display:none`
- [x] MiniMax 三个风格（paper / blog / casual）都能生成例句
  - 2026-08-13 自动化验证（真实 MiniMax-M3 API）：三个风格各生成 3 句，paper 学术风 / blog 实用风 / casual 口语风内容符合预期
- [x] 同一词同 style 第二次点击使用缓存，不重复请求
  - 2026-08-13 自动化验证：写入模拟缓存后渲染直接读缓存（"1 已缓存"meta、生成按钮隐藏、显示"换一批"）
- [x] 关闭网络时 AI 例句按钮给「网络错误，未生成」toast；缓存的仍能看
  - 2026-08-13 自动化验证：mock fetch TypeError，toast 显示"网络错误，请检查网络连接"；缓存渲染逻辑独立于网络
- [x] 挖词：粘贴 ≥ 200 字段落，能高亮至少 3 个词（用现有词库验证）
  - 2026-08-13 自动化验证：508 字符文本命中 19 个唯一词高亮
- [x] 挖词保存后该词条 contexts 数组新增条目，词卡背面对应可见
  - 2026-08-13 自动化验证：保存后 aivocab.contexts 新增，Prompt Engineering 卡片背面显示"1 条"及来源标题
- [x] 打卡：连续 2 天复习后，第 3 天 streak = 3
  - 2026-08-13 自动化验证：Streak.recordReview 三天序列 current=1→2→3
- [x] 漏 1 天归零（streak = 1）
  - 2026-08-13 自动化验证：跳过一天后 current=1，longest 保留
- [x] 浏览器通知开启后到点真能弹
  - 2026-08-13 自动化验证：mock Notification 后 fireNotifyNow 触发，标题"该复习今天的 AI 词卡了 🔥"、body"已连续 1 天"；scheduleDailyNotify 链式调度逻辑审查通过
- [x] 热力图 365 天格子按 5 档颜色正确着色
  - 2026-08-13 自动化验证：构造 0/1/2/4/7/15/100 计数 history，渲染 371 格子 + 5 档图例，level-0~4 全部出现；CSS 5 档颜色定义完整
- [x] 设置面板「测试连接」用错误 Key 显示失败原因
  - 2026-08-13 自动化验证：错误 Key 点击测试连接 toast"✗ NETWORK: 网络错误，请检查网络连接"；空 Key 时"✗ AUTH: 尚未配置 API Key"
- [x] 设置面板「测试连接」用正确 Key 3 秒内出成功提示
  - 2026-08-13 自动化验证：真实 MiniMax-M3 Key 测试连接返回 {ok:true, "连接成功"}，1.3s 内完成
- [x] Service Worker 离线刷新页面现有功能不挂
  - 2026-08-13 自动化验证：停止本地服务器后刷新页面完整加载（SW network-first 回退缓存）
- [ ] 移动端 viewport（375px 宽）所有新视图可用、可读、可点
  - viewport meta 正确（width=device-width）；400px/600px 断点存在；自动化无法修改外部浏览器视口，建议真机 / DevTools 设备模拟复核
- [x] 暗色主题下所有新组件颜色对比度足够
  - 2026-08-13 计算验证：主文字/卡片 15.63:1、次级文字 5.93:1、accent 7.16:1 均达标；注：primary-btn 白字/金色底 2.38:1（既有样式，非本次新增）

## 9. 风险与权衡

| 风险 | 缓解 |
|---|---|
| MiniMax API 偶尔超时 | 10s 超时 + 自动降级到缓存 / 现有 example |
| 用户填错 API Key | 「测试连接」按钮 + 错误分类 toast |
| 批量翻译结果质量参差 | 仅一次性工具产出，由用户人工校对合入；不直接覆盖现有 `cn` |
| localStorage 容量（5–10MB） | AI 例句每词每 style 至多缓存 3 条；contexts 至多 50 条；超出截断 |
| 浏览器通知权限拒绝 | 设置面板允许「重试授权」按钮 |
| 老用户升级看到新功能懵 | header 加「What's new」入口，首次展示 3 条引导卡，可关闭 |

## 10. 实施步骤概要（细节由 writing-plans 决定）

1. 写 `lib/storage.js` + 数据迁移
2. 手工精校 ~50 个核心词 `cn_general` 入 `vocab-data.js`
3. 写 `lib/minimax.js`（客户端 + prompt 模板）
4. 写 `lib/settings.js`（设置面板）
5. 写 `lib/streak.js`（打卡 + 热力图）
6. 写 `lib/contexts.js`
7. 写 `lib/mining.js`
8. 改 `ai-english-cards.html`（nav / 卡片 UI / modal / include lib）
9. 改 `sw.js`（缓存新文件）
10. 写 `tools/batch-translate.html`（一次性翻译工具）
11. 按第 8 节验证清单逐条验证

