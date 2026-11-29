import { monthHolidays, redDates } from "../../lib/scheduler";

// 左側步驟欄：每一步顯示實際狀態，點了跳到該區
export function StepRail({ state, filledCount }) {
  const month = state.settings.month;
  const r = state.result;
  const steps = [
    { id: "staff", title: "人員與休假", status: `${state.staff.length} 位，${filledCount} 位已填本月` , done: state.staff.length > 0 && filledCount === state.staff.length },
    { id: "rules", title: "紅字與規則", status: `紅字 ${redDates(state.settings, month).length} 天（含國定假日 ${monthHolidays(state.settings, month).length}）`, done: true },
    { id: "resultSection", title: "班表", status: r ? (r.shortages.length ? `缺 ${r.shortages.length} 個班位` : r.edited ? "已排好，有手動調整" : "已排好") : "還沒生成", done: !!r && !r.shortages.length },
  ];
  const go = (id) => { const el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); };
  return (
    <nav aria-label="排班步驟" className="no-print sticky top-[96px] max-lg:hidden">
      <ol className="m-0 list-none p-0">
        {steps.map((s, i) => (
          <li key={s.id} className="relative pb-6 pl-10 last:pb-0">
            {i < steps.length - 1 && <span aria-hidden className="absolute left-[13px] top-8 bottom-0 w-px bg-line" />}
            <span aria-hidden className={"absolute left-0 top-0.5 grid size-7 place-items-center rounded-full text-[0.85rem] font-bold " + (s.done ? "bg-accent text-white" : "border-[1.5px] border-line bg-white text-dim")}>{s.done ? "✓" : i + 1}</span>
            <button type="button" onClick={() => go(s.id)} className="block text-left">
              <span className="block font-hand text-[1.1rem] font-bold text-ink hover:underline">{s.title}</span>
              <span className="block text-[0.82rem] leading-snug text-dim">{s.status}</span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
