# AI 中繼站（Cloudflare Workers）

網站的「AI 助手」透過這個中繼站呼叫 Google Gemini。Gemini 金鑰只放在 Cloudflare，網站和 GitHub 上都看不到。

## 防濫用
- 店內通行碼：請求要帶正確的 `X-Access-Code` 才會處理
- 只接受 `ALLOWED_ORIGINS` 列出的網站
- 每個 IP 每分鐘最多 `RATE_PER_MINUTE` 次、每次請求最多約 60KB、AI 回覆最多 1024 tokens

## 部署
```bash
cd worker
npx wrangler login                     # 開瀏覽器登入 Cloudflare
npx wrangler secret put GEMINI_API_KEY # 貼上 Gemini 金鑰
npx wrangler secret put ACCESS_CODE    # 自訂店內通行碼
npx wrangler deploy                    # 部署，最後會印出 https://shift-ai.xxx.workers.dev
```
部署後把網址填到 `src/lib/ai.js` 的 `DEFAULT_ENDPOINT`，同事打開網站只要輸入通行碼。

要換模型或允許的網站，改 `wrangler.toml` 的 `[vars]` 再 `npx wrangler deploy`。
