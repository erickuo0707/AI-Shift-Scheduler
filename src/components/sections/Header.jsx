import { MonthPicker } from "../MonthPicker";
import { ThemeToggle } from "../ThemeToggle";

export function Header({ month, onMonth, monthsWithData }) {
  return (
    <header className="no-print sticky top-0 z-40 border-b border-line bg-paper/80 backdrop-blur-md">
      <div className="mx-auto flex h-[76px] w-[min(1320px,calc(100%-40px))] items-center justify-between gap-3 max-sm:w-[calc(100%-22px)]">
        <div className="flex items-center gap-3">
          <img
            src={`${import.meta.env.BASE_URL}favicon.svg`}
            alt="ShiftWell"
            width={40}
            height={40}
            className="size-10 shrink-0 select-none"
          />
          <div className="text-[1.25rem] font-extrabold tracking-[-0.01em] text-ink max-md:hidden">shift<span className="text-accent">well</span></div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-[0.85rem] font-bold text-dim max-lg:hidden">排班月份</span>
          <MonthPicker value={month} onChange={onMonth} monthsWithData={monthsWithData} />
        </div>
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-2 text-[0.8rem] font-bold text-dim max-xl:hidden">
            <span className="size-1.5 rounded-full bg-accent" />資料只存在此瀏覽器
          </span>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
