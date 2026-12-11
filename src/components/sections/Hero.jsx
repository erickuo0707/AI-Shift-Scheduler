import { Mascot } from "../Mascot";

const STEPS = [
  ["建立團隊", "PT 勾可上班日，正職標 X／△"],
  ["設定規則", "紅字天數、休息間隔、全天班"],
  ["生成班表", "檢查缺口，下載或列印"],
];

export function Hero() {
  return (
    <div className="no-print">
      <section className="relative mt-14 mb-12 text-center">
        <div aria-hidden className="pointer-events-none absolute left-1/2 top-[-120px] -z-10 h-[420px] w-[900px] max-w-[120vw] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--color-accent)_22%,transparent),color-mix(in_oklab,var(--color-leave)_10%,transparent)_55%,transparent)]" />
        <div className="inline-flex items-center gap-2 rounded-full border border-line bg-surface/70 px-4 py-1.5 shadow-soft">
          <span className="size-1.5 rounded-full bg-accent" />
          <span className="eyebrow">Shift planning · 門市排班</span>
        </div>
        <div className="mt-5 flex justify-center">
          <Mascot mood="default" size={110} className="size-[110px] max-sm:size-[72px]" />
        </div>
        <h1 className="mx-auto mt-3 mb-6 max-w-[16ch] text-[clamp(2.4rem,7vw,4.6rem)] font-extrabold leading-[1.12] tracking-[-0.03em] text-ink">
          把每個人的需求，<br className="max-sm:hidden" />排進一張<span className="tide-text">好班表。</span>
        </h1>
        <p className="mx-auto m-0 max-w-[720px] text-[1.1rem] leading-[1.8] text-dim">
          PT 勾可上班的日期，正職標「X 必休」或「△ 希望休」。系統先排滿正職，再兼顧帶班、休息間隔與班別偏好，標出排不滿的缺額。
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <a href="#staff" className="btn btn-primary">開始排班 <span aria-hidden>→</span></a>
          <a href="#rules" className="btn">看排班規則</a>
        </div>
      </section>

      <div className="mb-4 grid grid-cols-3 gap-4 max-sm:grid-cols-1">
        {STEPS.map(([title, desc], i) => (
          <div key={title} className="flex items-center gap-4 rounded-[24px] border border-line bg-surface/80 px-5 py-5 shadow-soft">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-accent-soft text-[1.1rem] font-extrabold text-accent-2 tabular-nums">{i + 1}</span>
            <div>
              <strong className="block text-[1.15rem] font-extrabold text-ink">{title}</strong>
              <span className="text-[0.88rem] text-dim">{desc}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
