# 部署指南

把 AI 英语词卡推到手机上当 APP 用。前端**已经在线**（GitHub Pages），你现在只差一步：建 Render 后端。

## 架构

```
┌──────────────────────────┐        ┌──────────────────────┐
│  GitHub Pages（已部署）   │ HTTPS  │  Render Web Service  │
│  静态前端 + PWA           │ ─────> │  Node.js + edge-tts  │
│  yonggeda0-ux.github.io  │        │  *.onrender.com      │
└──────────────────────────┘        └──────────────────────┘
```

- 前端：GitHub Pages 已自动部署（推 master 即更新），PWA manifest + SW + 图标齐备
- 后端：Render 免费实例跑 `server.js`（edge-tts 需要 Node，跑不了 Cloudflare Workers）
- 前端代码已**自动识别**后端地址：localhost 走本地代理，公网域名走 `https://ai-english-vocab-tts.onrender.com`
- 若你的 Render 服务名不同，只改 `ai-english-cards.html` 头部 `window.__TTS_BASE__` 那一行

---

## 你只需要做这一步：Render 一键部署

仓库根已有 `render.yaml`，免填表单。

1. 打开 [render.com](https://render.com)，用 GitHub 账号登录
2. 顶部 **New +** → **Blueprint**
3. 选 `yonggeda0-ux/ai-english-vocab`
4. Render 读到 `render.yaml` 后给预览，点 **Apply**
5. 等 2-3 分钟，拿到 `https://ai-english-vocab-tts.onrender.com`
6. 浏览器打开 `https://ai-english-vocab-tts.onrender.com/api/health`
   - 返回 `{"ok":true,...}` = 成功
   - 首次可能要等 30-50 秒（免费实例冷启动），耐心刷新

**之后每次 `git push` 到 master，Render 自动重新部署，不用管。**

---

## 手机安装（后端建好后）

### 安卓 Chrome
1. 打开 `https://yonggeda0-ux.github.io/ai-english-vocab/`（根路径自动跳主页面）
2. 右上角菜单 → **添加到主屏幕** / **安装应用**
3. 桌面出现「AI词卡」图标，点开全屏运行，和原生 APP 一样

### iPhone Safari
1. Safari 打开同一地址
2. 底部分享 → **添加到主屏幕**
3. 桌面出现图标，点开全屏

### 验证清单
- [ ] 桌面图标全屏启动（无地址栏）
- [ ] 发音正常（Edge 神经语音）
- [ ] 断网重开仍能加载（离线缓存）
- [ ] 学习进度、掌握记录还在（localStorage）

---

## 常见问题

| 现象 | 原因 | 解法 |
|---|---|---|
| 发音失败，自动降级浏览器语音 | Render 后端在冷启动或没建 | 等 1 分钟重试；或确认 Blueprint 已 Apply |
| 设置页提示「Edge TTS 后端不可达」 | 同上 | 同上 |
| 图标不显示/安装时提示缺图标 | 旧手机缓存了旧 manifest | 清浏览器缓存重装；SW 已升 v11 会自动更新 |
| 根路径 404 | 旧部署没有 index.html | 已加 index.html 重定向，push 后自动生效 |

## 保活（可选）

Render 免费实例 15 分钟无请求会睡，冷启动 30-50 秒。介意的话：
- [cron-job.org](https://cron-job.org) 建个每 14 分钟 GET `/api/health` 的任务，免费保活
- 或升级 $7/月常驻实例（自用没必要）

## 更新流程

日常改代码：`git add -A && git commit -m "xxx" && git push`，Pages 和 Render 都自动部署。

## 撤销

- Render：Dashboard → 选服务 → Settings → Delete
- 零成本试错，删了重来没负担

---

*（旧方案 Cloudflare Pages 已不需要：GitHub Pages 免费、自动 HTTPS、够用。若以后要自定义域名再考虑。)*
