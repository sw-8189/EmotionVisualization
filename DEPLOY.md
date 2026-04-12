# GitHub Pages + 安全中转部署

## 目标
- GitHub 仓库不出现阿里 API Key
- GitHub Pages 页面也不暴露 API Key
- 前端仍可正常调用大模型

## 1) 部署中转服务（Cloudflare Workers）
在 `proxy/` 目录执行：

```bash
npm i -g wrangler
cd proxy
wrangler login
wrangler secret put DASHSCOPE_API_KEY
wrangler deploy
```

部署成功后会得到一个 URL，例如：
`https://complex-plane-proxy.xxx.workers.dev`

## 2) 配置前端环境变量
本地开发时，新建 `.env.local`：

```env
VITE_DASHSCOPE_APP_ID=2506340
VITE_DASHSCOPE_MODEL=qwen-plus
VITE_AI_PROXY_URL=https://complex-plane-proxy.xxx.workers.dev
```

生产部署默认读取仓库中的 `.env.production`。请把其中的 `VITE_AI_PROXY_URL` 改成你自己的 worker 地址并提交。

## 3) GitHub Pages 自动部署
推送 `master` 分支，GitHub Actions 会自动构建并部署到 Pages。

## 4) 安全说明
- API Key 仅存于 Worker 的 secret，不进 GitHub，不进浏览器。
- 前端只能看到中转 URL，看不到阿里 key。
- 如果 key 泄露，立即在阿里控制台轮换并重新 `wrangler secret put`。

