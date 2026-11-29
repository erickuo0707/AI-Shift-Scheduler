import { coveredSlotIds, monthDates, redDates } from "../../lib/scheduler";

// 頁首：本月標題、狀態一句話、生成按鈕
export function MonthIntro({ state, onGenerate, busy }) {
  const [y, m] = state.settings.month.split("-").map(Number);
  const r = state.result;
  let line;
  if (r) {
    const required = r.slots.filter((s) => !s.optional);
    const covered = coveredSlotIds(r);
    const done = required.filter((s) => covered.has(s.id)).length;
    const ext = r.assignments.filter((a) => a.slot.extended).length;
    line = done === required.length
      ? `${required.length} 個必要班位全部排好了${ext ? `，其中 ${ext} 天有人上全天班` : ""}。點下面的班表可以自己調整。`
      : `還有 ${required.length - done} 個班位排不到人，往下看缺額原因。`;
  } else {
    line = `這個月有 ${monthDates(state.settings.month).length} 天、紅字 ${redDates(state.settings, state.settings.month).length} 天。先確認大家能上的日子，再生成班表。`;
  }
  return (
    <section className="no-print mt-10 mb-8 flex flex-wrap items-end justify-between gap-6">
      <div className="max-w-[720px]">
        <h1 className="m-0 font-hand text-[clamp(2.4rem,6vw,3.6rem)] font-bold leading-[1.1] text-ink"><span className="whitespace-nowrap">{y} 年 {m} 月</span><span className="whitespace-nowrap">內場排班</span></h1>
        <p className="mt-3 mb-0 text-[1.05rem] leading-relaxed text-dim">{line}</p>
      </div>
      <button onClick={onGenerate} disabled={busy} className="btn btn-primary px-7 py-3.5 text-[1.1rem] disabled:cursor-wait disabled:opacity-70 max-sm:w-full max-sm:justify-center">
        {busy ? <><span className="inline-block size-5 animate-spin rounded-full border-[3px] border-white/30 border-t-white" /> 排班中…</> : r ? "重新生成班表" : "生成班表"}
      </button>
    </section>
  );
}
