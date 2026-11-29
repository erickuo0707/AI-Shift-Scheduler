import { MonthPicker } from "../MonthPicker";

export function Header({ month, onMonth, monthsWithData }) {
  return (
    <header className="no-print sticky top-0 z-40 border-b border-line bg-paper/90 backdrop-blur-md">
      <div className="mx-auto flex h-[72px] w-[min(1360px,calc(100%-40px))] items-center justify-between gap-3 max-sm:w-[calc(100%-22px)]">
        <div className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-lg bg-peach font-hand text-[1.15rem] font-bold text-[#8a4b2a]">班</span>
          <span className="font-hand text-[1.3rem] font-bold text-ink max-sm:hidden">排班助手</span>
        </div>
        <MonthPicker value={month} onChange={onMonth} monthsWithData={monthsWithData} />
        <span className="text-[0.82rem] text-dim max-lg:hidden">資料只存在這台電腦的瀏覽器</span>
      </div>
    </header>
  );
}
