# 部署指南

把 AI 英语词卡从本机 localhost 推到公网，让手机能装成 PWA 用。

## 架构

```
┌─────────────────────┐         ┌──────────────────────┐
│  Cloudflare Pages   │         │   Render Web Service │
│  (静态前端, 全球CDN)  │  HTTPS  │  (Node.js TTS 代理)  │
│  *.pages.dev        │ ──────> │  *.onrender.com      │
│                     │         │  /api/tts, /api/...  │
└─────────────────────┘         └──────────────────────┘
         ▲                                ▲
         │                                │
    用户手机/电脑                    用户手机/电脑
   (添加到主屏幕 PWA)              (TTS 请求经 CORS 放行)
```

- 前端：纯静态资源 → Cloudflare Pages（免费、自动 HTTPS、全球 CDN）
- 后端：Node.js + edge-tts → Render 免费实例（常驻、冷启动 30-50 秒）
- 跨域：白名单 CORS（已写在 `server.js`）
- TTS 端点可配置：HTML 头部 `window.__TTS_BASE__`

> **为什么不用 Cloudflare Workers 跑后端？**
> edge-tts 依赖 Node.js 长 WebSocket + Buffer，CF Workers 沙箱跑不动。后端必须用支持 Node 的平台。

---

## 第一步：后端部署到 Render（先做这个，前端要等它域名）

### 快速路径：Render Blueprint 一键（推荐）

仓库根目录已有 `render.yaml` 配置文件，可以免填表单一键部署。

1. 注册 [render.com](https://render.com)（GitHub 登录最快）
2. 顶部 **New +** → **Blueprint**
3. **Connect a repository**：选 `yonggeda0-ux/ai-english-vocab`
4. Render 自动识别 `render.yaml`，给出预览（服务名、region、build/start command）
5. 点 **Apply** → 2-3 分钟部署完成
6. 拿到 `https://ai-english-vocab-tts.onrender.com` 域名

后续每次 `git push` 到 main 分支，Render 自动重新部署。

### 详细路径：手动 Web Service（备选）

如果 Blueprint 模式出问题（比如 YAML 报错），用手动表单：

1. 注册 [render.com](https://render.com)（GitHub 登录最快）
2. 顶部 **New +** → **Web Service**
3. **Connect a repository**：选 `yonggeda0-ux/ai-english-vocab`
4. 配置：
   - **Name**：`ai-english-vocab-tts`（可改）
   - **Region**：`Singapore`（离国内近）
   - **Branch**：`main`
   - **Root Directory**：留空（项目根）
   - **Runtime**：`Node`
   - **Build Command**：`npm install --omit=dev`（生产依赖，不装 playwright）
   - **Start Command**：`node server.js`
   - **Instance Type**：`Free`
   - **Advanced** → **Health Check Path**：`/api/health`
5. 点 **Create Web Service**，等 2-3 分钟首次部署完成
6. 拿到域名 `https://ai-english-vocab-tts.onrender.com`
7. **测试后端**：
   - 浏览器打开 `https://ai-english-vocab-tts.onrender.com/api/health` → 应返回 `{"ok":true,...}`
   - 浏览器打开 `https://ai-english-vocab-tts.onrender.com/api/tts?text=hello&voice=en-US-AriaNeural` → 应下载 MP3

> **第一次 /api/tts 可能要等 30-50 秒**（免费实例冷启动）。第二次秒返。

---

## 第二步：前端部署到 Cloudflare Pages

1. 注册 [dash.cloudflare.com](https://dash.cloudflare.com)
2. 左侧 **Workers & Pages** → **Create** → **Pages** → **Connect to Git**
3. 选 `yonggeda0-ux/ai-english-vocab`
4. 配置：
   - **Project name**：`ai-english-vocab`（决定你的二级域名前缀）
   - **Production branch**：`main`
   - **Build command**：留空（纯静态，无需 build）
   - **Build output directory**：`.`（项目根就是部署根）
5. 点 **Save and Deploy**，等 1-2 分钟
6. 拿到域名 `https://ai-english-vocab.pages.dev`
7. **首次访问测试**：浏览器打开，应能看到完整 UI，词汇数据正常加载，发音会失败（因为 TTS 还没配）

---

## 第三步：打通前后端（CORS + TTS 端点）

### 3.1 把 Pages 域名加进后端 CORS 白名单

打开 `server.js`，找到这段：

```javascript
const CORS_ALLOWED_ORIGINS = new Set([
  'http://localhost:8765',
  'http://127.0.0.1:8765',
  // Add your deployed Pages origins here, e.g.:
  // 'https://ai-english-vocab.pages.dev',
  // 'https://your-custom-domain.com',
]);
```

把注释行解注释 + 改成你实际的 Pages 域名：

```javascript
const CORS_ALLOWED_ORIGINS = new Set([
  'http://localhost:8765',
  'http://127.0.0.1:8765',
  'https://ai-english-vocab.pages.dev',
]);
```

提交并 push：

```bash
git add server.js
git commit -m "deploy: allow CORS from pages.dev"
git push
```

Render 会自动重新部署，1-2 分钟后生效。

### 3.2 把后端地址注入前端

打开 `ai-english-cards.html`，找到 `<title>` 下面这行：

```html
<script>window.__TTS_BASE__ = '';</script>
```

改成：

```html
<script>window.__TTS_BASE__ = 'https://ai-english-vocab-tts.onrender.com';</script>
```

提交并 push：

```bash
git add ai-english-cards.html
git commit -m "deploy: point TTS to onrender.com"
git push
```

Cloudflare Pages 会在 30 秒内自动重新部署。

---

## 第四步：手机验证（PWA 安装）

### 安卓 Chrome
1. 手机浏览器打开 `https://ai-english-vocab.pages.dev`
2. 等页面完全加载（图标、词汇都出来）
3. 右上角菜单 → **添加到主屏幕** / **安装应用**
4. 桌面出现 "AI词卡" 图标
5. 点桌面图标 → 全屏启动（无浏览器地址栏）
6. 测试发音、词汇、离线（断 Wi-Fi 重开看是否还能加载）

### iPhone Safari
1. Safari 打开 `https://ai-english-vocab.pages.dev`
2. 等页面完全加载
3. 底部分享按钮 → **添加到主屏幕**
4. 桌面出现图标，点开全屏
5. iOS PWA 限制：发音需在线、缓存空间较小、首次启动比安卓慢半秒

---

## 常见坑

| 现象 | 原因 | 解法 |
|---|---|---|
| 浏览器提示 CORS 错误 | Pages 域名没加进 `CORS_ALLOWED_ORIGINS` | 改 server.js + push + 等 Render 重启 |
| 发音加载失败（Network） | 后端冷启动中（首次 30-50 秒） | 等 1 分钟重试；或在 Render 配 cron 每 14 分钟 ping `/api/health` 保活 |
| 发音加载失败（404） | `window.__TTS_BASE__` 没改对 | 检查 HTML 头部那行脚本 |
| 手机 PWA 看不到发音设置 | iOS Safari 对 `Audio` 标签自动播放有限制 | 需要用户交互（点喇叭）触发 |
| Render 实例被休眠 | 免费实例 15 分钟无请求会睡 | 同上 cron 保活；或升级到 $7/月常驻 |
| Pages 部署报 "build failed" | 误填了 build command | Build command 留空、Build output 填 `.` |

---

## 保活小技巧（可选）

免费 Render 实例 15 分钟无请求后休眠，下次首请求要等 30-50 秒冷启动。两个解法：

**方案 A：cron-job.org 免费 ping（推荐）**
- 注册 [cron-job.org](https://cron-job.org)
- 创建 cron job：每 14 分钟 GET `https://ai-english-vocab-tts.onrender.com/api/health`
- 免费额度够用

**方案 B：升级到 Render 付费实例（$7/月）**
- 永远不睡，性能稳定
- 个人用没必要

---

## 更新部署

日常代码改动：

```bash
git add .
git commit -m "xxx"
git push
```

Pages 和 Render 都会自动重新部署。无需手动操作。

---

## 撤销 / 删除

- **Cloudflare Pages**：Workers & Pages → 选项目 → Settings → Delete
- **Render**：Dashboard → 选 service → Settings → Delete Web Service

零成本试错，删了重来毫无负担。