import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { IconSparkles, IconX } from "./Icons";
import { aiSettings, askAI, describeAction } from "../lib/ai";

const EXAMPLES = ["Jerry 12/5、12/8 不能上", "Sammy 這個月只能週二週四", "為什麼 12/5 只有一個人？", "12/10 讓 Wen 上晚班"];

// 右下角的 AI 助手：說一句話 → AI 提議變更 → 確認後套用
export function AssistantPanel({ state, onApply }) {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState([]); // { role: "user"|"model", text, actions?, status? }
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [endpoint, setEndpoint] = useState(aiSettings.endpoint());
  const [code, setCode] = useState(aiSettings.code());
  const listRef = useRef(null);
  const needsSetup = !aiSettings.endpoint() || !aiSettings.code();

  useEffect(() => { if (open && needsSetup) setShowSettings(true); }, [open, needsSetup]);
  useEffect(() => { if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight; }, [msgs, busy]);

  const send = async (text) => {
    const message = (text ?? input).trim();
    if (!message || busy) return;
    setInput("");
    const history = msgs.filter((m) => m.text).map((m) => ({ role: m.role, text: m.text }));
    setMsgs((m) => [...m, { role: "user", text: message }]);
    setBusy(true);
    try {
      const { reply, actions } = await askAI({ message, history, state });
      setMsgs((m) => [...m, { role: "model", text: reply || (actions.length ? "我整理了要改的地方，確認後按「套用」：" : "我沒有聽懂，可以換個說法嗎？"), actions, status: actions.length ? "pending" : null }]);
    } catch (e) {
      setMsgs((m) => [...m, { role: "model", text: "⚠️ " + e.message, error: true }]);
    } finally {
      setBusy(false);
    }
  };
  const decide = (idx, ok) => {
    const m = msgs[idx];
    if (ok) onApply(m.actions.filter((a) => !describeAction(state, a).error));
    setMsgs((list) => list.map((x, i) => (i === idx ? { ...x, status: ok ? "applied" : "dismissed" } : x)));
  };
  const saveSettings = () => { aiSettings.save({ endpoint, code }); setShowSettings(false); };

  return (
    <div className="no-print">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open}
        className="fixed right-4 bottom-[96px] z-50 inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-[0.92rem] font-bold text-white shadow-[0_12px_30px_-10px_rgba(12,17,27,0.6)] hover:bg-[#222a38] max-sm:bottom-[76px]">
        {open ? <IconX /> : <IconSparkles />} AI 助手
      </button>
      <AnimatePresence>
        {open && (
          <motion.div role="dialog" aria-label="AI 助手"
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} transition={{ duration: 0.18 }}
            className="fixed right-4 bottom-[148px] z-50 flex h-[min(560px,calc(100vh-200px))] w-[min(400px,calc(100vw-32px))] flex-col overflow-hidden rounded-[22px] border border-line bg-white shadow-[0_30px_80px_-24px_rgba(12,17,27,0.45)] max-sm:bottom-[128px]">
            <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
              <div>
                <div className="text-[1.05rem] font-extrabold text-ink">AI 助手</div>
                <div className="text-[0.75rem] text-dim">用說的填休假、改班、問問題</div>
              </div>
              <button type="button" className="btn btn-sm" onClick={() => setShowSettings((s) => !s)}>設定</button>
            </div>

            {showSettings && (
              <div className="grid gap-3 border-b border-line bg-[#f7f8fa] px-5 py-4">
                {!aiSettings.hasDefaultEndpoint() && (
                  <label className="grid gap-1.5">
                    <span className="label">中繼站網址</span>
                    <input className="input" placeholder="https://shift-ai.xxx.workers.dev" value={endpoint} onChange={(e) => setEndpoint(e.target.value)} />
                  </label>
                )}
                <label className="grid gap-1.5">
                  <span className="label">店內通行碼</span>
                  <input className="input" type="password" autoComplete="off" placeholder="問店長拿" value={code} onChange={(e) => setCode(e.target.value)} />
                </label>
                <p className="m-0 text-[0.75rem] leading-relaxed text-dim">使用時，人員名字和可上班日會送到 AI 服務（Google Gemini）處理。通行碼只存在這台電腦的瀏覽器。</p>
                <button type="button" className="btn btn-primary justify-center" onClick={saveSettings}>儲存</button>
              </div>
            )}

            <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
              {!msgs.length && (
                <div className="text-[0.88rem] text-dim">
                  <p className="mt-0">你可以這樣說：</p>
                  <div className="flex flex-wrap gap-2">
                    {EXAMPLES.map((e) => <button key={e} type="button" className="btn btn-sm" onClick={() => send(e)} disabled={needsSetup}>{e}</button>)}
                  </div>
                </div>
              )}
              {msgs.map((m, i) => (
                <div key={i} className={m.role === "user" ? "flex justify-end" : ""}>
                  <div className={"max-w-[88%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-[0.9rem] leading-relaxed " + (m.role === "user" ? "bg-ink text-white" : m.error ? "bg-rose-50 text-rose-700" : "bg-[#f3f4f6] text-ink")}>
                    {m.text}
                    {m.actions && m.actions.length > 0 && (
                      <div className="mt-2.5 grid gap-1.5">
                        <ul className="m-0 grid list-none gap-1 p-0">
                          {m.actions.map((a, j) => {
                            const d = describeAction(state, a);
                            return <li key={j} className={"rounded-lg bg-white px-3 py-1.5 text-[0.85rem] " + (d.error ? "text-rose-600 line-through decoration-rose-300" : "text-ink")}>{d.text}</li>;
                          })}
                        </ul>
                        {m.status === "pending" && (
                          <div className="mt-1 flex gap-2">
                            <button type="button" className="btn btn-sm btn-primary" onClick={() => decide(i, true)}>套用</button>
                            <button type="button" className="btn btn-sm" onClick={() => decide(i, false)}>不要</button>
                          </div>
                        )}
                        {m.status === "applied" && <span className="text-[0.8rem] font-bold text-emerald-700">已套用</span>}
                        {m.status === "dismissed" && <span className="text-[0.8rem] text-dim">沒有套用</span>}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {busy && <div className="text-[0.85rem] text-dim">思考中…</div>}
            </div>

            <form className="flex gap-2 border-t border-line px-4 py-3" onSubmit={(e) => { e.preventDefault(); send(); }}>
              <input className="input flex-1" placeholder={needsSetup ? "請先在「設定」填通行碼" : "例如：Jerry 12/5 不能上"} value={input} onChange={(e) => setInput(e.target.value)} disabled={needsSetup || busy} />
              <button type="submit" className="btn btn-primary" disabled={needsSetup || busy || !input.trim()}>送出</button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
