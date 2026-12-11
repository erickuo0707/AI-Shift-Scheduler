import { useEffect, useState } from "react";
import { Dialog } from "../ui/Dialog";
import { IconX } from "../Icons";
import { CUSTOM, FULL_DAY, OFF, dayLabel, manualChoices, manualWarnings, parseDate } from "../../lib/scheduler";

const Warn = ({ list }) => list.map((w) => <span key={w} className="rounded-full bg-warn-bg px-2.5 py-0.5 text-[0.75rem] font-bold text-warn ring-1 ring-warn-line">{w}</span>);

// 點班表格子後的手動改班視窗
export function CellEditDialog({ state, cell, onClose, onApply }) {
  const open = !!cell && !!state.result;
  const person = open ? state.staff.find((p) => p.id === cell.personId) : null;
  const current = open ? state.result.assignments.filter((a) => a.employeeId === cell.personId && a.slot.date === cell.date) : [];
  const first = current[0];
  const currentId = first ? (first.slot.shiftId === CUSTOM ? CUSTOM : first.slot.covers && first.slot.covers.length > 1 ? FULL_DAY : first.slot.shiftId) : OFF;
  const [custom, setCustom] = useState({ start: "17:00", end: "21:00" });
  const [showCustom, setShowCustom] = useState(false);
  useEffect(() => {
    if (!open) return;
    setShowCustom(currentId === CUSTOM);
    setCustom(currentId === CUSTOM ? { start: first.slot.start, end: first.slot.end } : { start: "17:00", end: "21:00" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, cell && cell.personId, cell && cell.date]);
  const d = open ? parseDate(cell.date) : null;
  const customValid = custom.start && custom.end && custom.start !== custom.end;
  return (
    <Dialog open={open && !!person} onClose={onClose} labelledBy="cellEditTitle">
      {open && person && (
        <div className="p-6 sm:p-8">
          <div className="mb-6 flex items-start justify-between gap-4">
            <div>
              <div className="eyebrow mb-2">手動調整</div>
              <h2 id="cellEditTitle" className="m-0 text-[1.5rem] font-extrabold tracking-[-0.01em] text-ink">
                {person.name} · {d.getMonth() + 1}/{d.getDate()}（{dayLabel(d.getDay())}）
              </h2>
              <p className="mt-1 text-[0.9rem] text-dim">
                目前：{current.length ? current.map((a) => a.slot.shiftName + " " + a.slot.start + "–" + a.slot.end).join("、") : "沒有排班"}
              </p>
            </div>
            <button type="button" className="btn btn-sm" onClick={onClose} aria-label="關閉"><IconX /></button>
          </div>
          <div className="grid gap-2.5">
            {manualChoices(state).map((c) => {
              const selected = c.id === currentId;
              if (c.id === CUSTOM) {
                const warnings = customValid ? manualWarnings(state, person.id, cell.date, CUSTOM, custom) : [];
                return (
                  <div key={c.id} className={"rounded-[20px] border-[1.5px] transition " + (showCustom ? "border-accent" : selected ? "border-accent bg-accent text-on-accent" : "border-line bg-surface hover:border-line-strong")}>
                    <button type="button" onClick={() => setShowCustom((v) => !v)} aria-expanded={showCustom}
                      className="flex w-full items-center justify-between gap-4 px-5 py-3.5 text-left">
                      <span className="flex items-baseline gap-3">
                        <strong className="text-[1.08rem]">其他</strong>
                        <span className={"text-[0.82rem] tabular-nums " + (selected && !showCustom ? "text-on-accent/75" : "text-dim")}>{selected ? first.slot.start + "–" + first.slot.end : "自訂時間"}</span>
                      </span>
                      <span className="text-[0.8rem] font-bold">{selected ? "目前" : showCustom ? "▴" : "▾"}</span>
                    </button>
                    {showCustom && (
                      <div className="flex flex-wrap items-end gap-3 border-t border-line px-5 py-4">
                        <label className="flex flex-col gap-1.5">
                          <span className="label">開始</span>
                          <input className="input w-[9rem]" type="time" value={custom.start} onChange={(e) => setCustom((x) => ({ ...x, start: e.target.value }))} />
                        </label>
                        <label className="flex flex-col gap-1.5">
                          <span className="label">結束</span>
                          <input className="input w-[9rem]" type="time" value={custom.end} onChange={(e) => setCustom((x) => ({ ...x, end: e.target.value }))} />
                        </label>
                        <button type="button" className="btn btn-primary" disabled={!customValid} onClick={() => onApply(CUSTOM, warnings, custom)}>套用</button>
                        <div className="flex w-full flex-wrap gap-1.5"><Warn list={warnings} /></div>
                      </div>
                    )}
                  </div>
                );
              }
              const warnings = selected ? [] : manualWarnings(state, person.id, cell.date, c.id);
              return (
                <button key={c.id} type="button" onClick={() => onApply(c.id, warnings)} aria-pressed={selected}
                  className={"flex items-center justify-between gap-4 rounded-[20px] border-[1.5px] px-5 py-3.5 text-left transition " + (selected ? "border-accent bg-accent text-on-accent" : "border-line bg-surface hover:border-line-strong hover:bg-surface-2")}>
                  <span className="flex items-baseline gap-3">
                    <strong className="text-[1.08rem]">{c.label}</strong>
                    {c.time && <span className={"text-[0.82rem] tabular-nums " + (selected ? "text-on-accent/75" : "text-dim")}>{c.time}</span>}
                  </span>
                  <span className="flex flex-wrap justify-end gap-1.5">
                    {selected && <span className="text-[0.8rem] font-bold">目前</span>}
                    <Warn list={warnings} />
                  </span>
                </button>
              );
            })}
          </div>
          <p className="mt-5 text-[0.85rem] text-dim">有提醒的選項仍可以選，改完缺額、工時和休假標記會自動重算。</p>
        </div>
      )}
    </Dialog>
  );
}
