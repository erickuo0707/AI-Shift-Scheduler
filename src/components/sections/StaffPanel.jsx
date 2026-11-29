import { Panel } from "../Panel";
import { IconPlus, IconRefresh } from "../Icons";
import { isWeekend, monthDates, monthHolidays, personAnnualLeaveDates, personAvailabilityDates, personMustOffDates, personPreferredOffDates } from "../../lib/scheduler";

const AVATAR = ["#d8efe3", "#dce3f8", "#fbefc5", "#fce4d6", "#f0e6f7", "#dff1f6"];
const avatarColor = (name) => AVATAR[[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % AVATAR.length];

export function StaffPanel({ state, onAdd, onEdit, onDelete, onReset }) {
  const month = state.settings.month;
  const dates = monthDates(month);
  const holidays = new Set(monthHolidays(state.settings, month));
  const shiftName = (id) => { const s = state.shifts.find((x) => x.id === id); return s ? s.name : ""; };
  return (
    <Panel
      className="no-print"
      id="staff"
      title="人員與休假"
      sub="點「編輯」標這個月能上的日子。PT 勾可以上班的日期；正職標 X 必休、△ 希望休或特休。"
      actions={<>
        <button className="btn" onClick={onReset}><IconRefresh />重設示範資料</button>
        <button className="btn btn-primary" onClick={onAdd}><IconPlus />新增人員</button>
      </>}
    >
      {!state.staff.length && <div className="rounded-xl border border-dashed border-line p-8 text-center text-dim">還沒有人員。按「新增人員」把店裡的同事加進來。</div>}
      <ul className="m-0 list-none divide-y divide-line p-0">
        {state.staff.map((p) => {
          const full = p.type === "正職";
          const avail = new Set(personAvailabilityDates(p, month));
          const must = new Set(personMustOffDates(p, month));
          const prefer = new Set(personPreferredOffDates(p, month));
          const annual = new Set(personAnnualLeaveDates(p, month));
          const allowed = (Array.isArray(p.allowedShiftIds) ? p.allowedShiftIds : state.shifts.map((s) => s.id)).map(shiftName).filter(Boolean);
          const summary = full
            ? [must.size && `X 必休 ${must.size} 天`, prefer.size && `△ 希望休 ${prefer.size} 天`, annual.size && `特休 ${annual.size} 天`].filter(Boolean).join("，") || "還沒標休假"
            : avail.size ? `可上 ${avail.size} 天` : "還沒勾可上班日";
          return (
            <li key={p.id} className="grid items-center gap-x-6 gap-y-3 py-4 first:pt-0 last:pb-0 md:grid-cols-[minmax(0,20rem)_minmax(0,1fr)_auto]">
              <div className="flex items-center gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-full font-hand text-[1.2rem] font-bold text-ink" style={{ background: avatarColor(p.name) }}>{[...p.name.replace(/^示範\s*/, "")][0] || "?"}</span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate font-hand text-[1.15rem] font-bold text-ink">{p.name}</span>
                    {p.lead && <span className="rounded-md bg-peach px-1.5 py-0.5 text-[0.72rem] font-bold text-[#8a4b2a]">帶班</span>}
                  </div>
                  <div className="text-[0.82rem] text-dim">{p.type}，可排{allowed.join("、") || "（無）"}{p.preferredShiftId ? `，偏好${shiftName(p.preferredShiftId)}` : ""}</div>
                </div>
              </div>
              <div className="min-w-0">
                <div className="strip" role="img" aria-label={`${p.name} 本月：${summary}`}>
                  {dates.map((d) => {
                    const cls = full ? (annual.has(d) ? "annual" : must.has(d) ? "must" : prefer.has(d) ? "prefer" : "") : avail.has(d) ? "on" : "";
                    return <i key={d} title={`${Number(d.slice(-2))} 日`} className={cls + (isWeekend(d) || holidays.has(d) ? " red-day" : "")} />;
                  })}
                </div>
                <div className="mt-1 text-[0.8rem] text-dim">{summary}</div>
              </div>
              <div className="flex gap-2 md:justify-end">
                <button className="btn btn-sm" onClick={() => onEdit(p.id)}>編輯</button>
                <button className="btn btn-sm btn-danger" onClick={() => onDelete(p)}>刪除</button>
              </div>
            </li>
          );
        })}
      </ul>
      {state.staff.length > 0 && (
        <div className="mt-5 flex flex-wrap gap-x-5 gap-y-1 text-[0.78rem] text-dim">
          <span className="flex items-center gap-1.5"><i className="inline-block size-3 rounded-sm bg-[#6fbf9a]" />PT 可上班</span>
          <span className="flex items-center gap-1.5"><i className="inline-block size-3 rounded-sm bg-[#c8344a]" />X 必休</span>
          <span className="flex items-center gap-1.5"><i className="inline-block size-3 rounded-sm bg-[#e2a33b]" />△ 希望休</span>
          <span className="flex items-center gap-1.5"><i className="inline-block size-3 rounded-sm bg-[#8b6bc6]" />特休</span>
          <span className="flex items-center gap-1.5"><i className="inline-block size-3 rounded-sm bg-[#eceee9] shadow-[inset_0_-2px_0_#e6a3ad]" />紅字日（底線）</span>
        </div>
      )}
    </Panel>
  );
}
