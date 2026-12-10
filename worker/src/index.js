// 排班助手 AI 中繼站：網站 → 這裡（檢查通行碼、來源、頻率）→ Gemini
// 金鑰只存在 Cloudflare 的 secret，網站拿不到。

const MAX_BODY = 60_000; // 每次請求最多約 60KB
const hits = new Map(); // 每個 IP 的呼叫紀錄（同一台機器內盡量限制）

const SYSTEM = `你是門市「內場排班」網站裡的助手，用繁體中文、簡短地回答。
你會收到 context：這個月的人員、各自可上班日或休假、班別，以及（若已生成）班表與缺額。
規則重點：早班 11:00–20:00、晚班 12:00–21:00 每天要有人；短班 10:30–16:00 有人才排；
正職月休天數＝當月紅字天數，X＝必休、△＝希望休、特休另計；PT 只排勾選可上班的日期。
- 使用者要「改資料或改班」時，一定要呼叫函式提出變更，不要只用文字說已改好；網站會讓使用者確認後才套用。
- 人名只能用 context 裡出現的名字；日期一律 YYYY-MM-DD，而且要在 context.month 這個月內。
- 「X 號」「幾號」指的是 context.month 的日期；「每週二」之類要展開成這個月所有符合的日期。
- 使用者問問題（為什麼缺人、誰排太多等）就根據 context 回答，不要編造。
- 不確定是誰或哪天時，先用文字問清楚，不要猜。`;

const TOOLS = [{
  functionDeclarations: [
    {
      name: "set_availability",
      description: "設定 PT 人員這個月可以上班的日期",
      parameters: {
        type: "object",
        properties: {
          person: { type: "string", description: "人員名字" },
          dates: { type: "array", items: { type: "string" }, description: "日期 YYYY-MM-DD" },
          mode: { type: "string", enum: ["add", "remove", "replace"], description: "add=加入可上班、remove=改成不能上、replace=整個月只剩這些日期" },
        },
        required: ["person", "dates", "mode"],
      },
    },
    {
      name: "set_fulltime_leave",
      description: "設定正職人員的休假標記",
      parameters: {
        type: "object",
        properties: {
          person: { type: "string" },
          dates: { type: "array", items: { type: "string" } },
          kind: { type: "string", enum: ["must", "prefer", "annual", "clear"], description: "must=X 必休、prefer=△ 希望休、annual=特休、clear=取消標記" },
        },
        required: ["person", "dates", "kind"],
      },
    },
    {
      name: "edit_shift",
      description: "直接修改已生成班表中某人某天的班（需要已經有班表）",
      parameters: {
        type: "object",
        properties: {
          person: { type: "string" },
          date: { type: "string" },
          shift: { type: "string", enum: ["早班", "晚班", "短班", "全天班", "休", "其他"] },
          start: { type: "string", description: "shift=其他 時的開始時間 HH:MM" },
          end: { type: "string", description: "shift=其他 時的結束時間 HH:MM" },
        },
        required: ["person", "date", "shift"],
      },
    },
    {
      name: "generate_schedule",
      description: "依目前資料重新生成這個月的班表",
      parameters: { type: "object", properties: {} },
    },
  ],
}];

function corsHeaders(origin) {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, X-Access-Code",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}
const json = (data, status, origin) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", ...(origin ? corsHeaders(origin) : {}) } });

function rateLimited(ip, perMinute) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < 60_000);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > perMinute;
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowed = (env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
    const okOrigin = allowed.includes(origin);

    if (request.method === "OPTIONS") return new Response(null, { status: okOrigin ? 204 : 403, headers: okOrigin ? corsHeaders(origin) : {} });
    if (!okOrigin) return json({ error: "這個網站不能使用此中繼站" }, 403);
    if (request.method !== "POST" || new URL(request.url).pathname !== "/chat") return json({ error: "Not found" }, 404, origin);
    if (!env.GEMINI_API_KEY || !env.ACCESS_CODE) return json({ error: "中繼站還沒設定金鑰或通行碼" }, 500, origin);
    if ((request.headers.get("X-Access-Code") || "") !== env.ACCESS_CODE) return json({ error: "通行碼不對" }, 401, origin);

    const ip = request.headers.get("CF-Connecting-IP") || "unknown";
    if (rateLimited(ip, Number(env.RATE_PER_MINUTE) || 12)) return json({ error: "問太快了，請等一分鐘再試" }, 429, origin);

    const raw = await request.text();
    if (raw.length > MAX_BODY) return json({ error: "內容太長" }, 413, origin);
    let body;
    try { body = JSON.parse(raw); } catch { return json({ error: "格式錯誤" }, 400, origin); }
    const message = String(body.message || "").slice(0, 1000);
    if (!message.trim()) return json({ error: "請輸入內容" }, 400, origin);
    const history = Array.isArray(body.history) ? body.history.slice(-8) : [];

    const contents = [
      ...history
        .filter((h) => h && (h.role === "user" || h.role === "model") && typeof h.text === "string")
        .map((h) => ({ role: h.role, parts: [{ text: h.text.slice(0, 1500) }] })),
      { role: "user", parts: [{ text: `context:\n${JSON.stringify(body.context || {})}\n\n使用者：${message}` }] },
    ];

    const model = env.GEMINI_MODEL || "gemini-3.5-flash-lite";
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM }] },
        contents,
        tools: TOOLS,
        generationConfig: { temperature: 0.2, maxOutputTokens: 1024 },
      }),
    });
    if (!res.ok) {
      const detail = (await res.text()).slice(0, 300);
      return json({ error: `AI 服務回應錯誤（${res.status}）`, detail }, 502, origin);
    }
    const data = await res.json();
    const parts = data?.candidates?.[0]?.content?.parts || [];
    const reply = parts.filter((p) => p.text).map((p) => p.text).join("\n").trim();
    const actions = parts.filter((p) => p.functionCall).map((p) => ({ name: p.functionCall.name, args: p.functionCall.args || {} }));
    return json({ reply, actions }, 200, origin);
  },
};
