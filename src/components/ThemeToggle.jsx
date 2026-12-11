import { useEffect, useState } from "react";

const KEY = "shiftwell.theme";
const OPTIONS = [
  ["light", "淺色", <path key="l" d="M12 4V2m0 20v-2m8-8h2M2 12h2m13.66-5.66 1.41-1.41M4.93 19.07l1.41-1.41m0-11.32L4.93 4.93m14.14 14.14-1.41-1.41M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z" />],
  ["dark", "深色", <path key="d" d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z" />],
  ["system", "跟隨系統", <path key="s" d="M4 5h16v11H4zM9 20h6m-3-4v4" />],
];

// 手機只顯示目前的模式，點它換下一個
const NEXT = { light: "dark", dark: "system", system: "light" };

function readTheme() {
  try { const t = localStorage.getItem(KEY); return t === "light" || t === "dark" ? t : "system"; } catch { return "system"; }
}

// 淺色／深色／跟隨系統
export function ThemeToggle() {
  const [theme, setTheme] = useState(readTheme);
  useEffect(() => {
    const root = document.documentElement;
    if (theme === "system") delete root.dataset.theme; else root.dataset.theme = theme;
    try { if (theme === "system") localStorage.removeItem(KEY); else localStorage.setItem(KEY, theme); } catch { /* 無法儲存就只套用這次 */ }
  }, [theme]);
  return (
    <div role="radiogroup" aria-label="顯示模式" className="flex items-center gap-0.5 rounded-full border border-line bg-surface p-1 shadow-soft max-sm:p-0.5">
      {OPTIONS.map(([id, label, icon]) => (
        <button key={id} type="button" role="radio" aria-checked={theme === id} title={label} aria-label={label} onClick={() => setTheme(theme === id ? NEXT[id] : id)}
          className={"grid size-8 place-items-center rounded-full transition " + (theme === id ? "bg-accent text-on-accent" : "text-dim hover:bg-surface-3 hover:text-ink max-sm:hidden")}>
          <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{icon}</svg>
        </button>
      ))}
    </div>
  );
}
