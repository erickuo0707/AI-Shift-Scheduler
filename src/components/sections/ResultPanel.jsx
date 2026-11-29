import { Panel } from "../Panel";
import { IconDownload, IconPrinter, IconSave } from "../Icons";
import { addDays, coveredSlotIds, isoDate, monthDates, parseDate, personAvailabilityDates, personMustOffDates, personPreferredOffDates, weekKey } from "../../lib/scheduler";

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function ResultPanel({ state, onCsv, onExcel, onBackup, onEditCell, onRestore }) {
  const result = state.result;
  const month = state.settings.month;
  const dates = monthDates(month);
  const covered = coveredSlotIds(result);
  const required = result.slots.filter((s) => !s.optional);
  const optional = result.slots.filter((s) => s.optional);
  const unfilled = result.shortages.length;
  const coveredReq = required.filter((s) => covered.has(s.id)).length;
  const extendedCount = result.assignments.filter((a) => a.slot.extended).length;
  const implicitDays = [...new Set((result.implicitCovered || []).map((id) => Number(id.slice(8, 10))))];
  const redSet = new Set(result.redDates || []);
  const offLabels = result.offLabels || {};
  const avoidCount = result.assignments.filter((a) => {
    const p = state.staff.find((x) => x.id === a.employeeId);
    return p && (p.avoidShiftId === a.slot.shiftId || personPreferredOffDates(p, month).includes(a.slot.date));
  }).length;

  const assignmentMap = new Map();
  result.assignments.forEach((a) => {
    const key = a.employeeId + "|" + a.slot.date;
    if (!assignmentMap.has(key)) assignmentMap.set(key, []);
    assignmentMap.get(key).push(a.manual ? { ...a.slot, manual: true } : a.slot);
  });
  assignmentMap.forEach((items) => items.sort((a, b) => a.start.localeCompare(b.start)));
  const shortagesByDate = new Map();
  (result.shortages || []).forEach((item) => {
    const slot = result.slots.find((s) => s.id === item.slotId); if (!slot) return;
    if (!shortagesByDate.has(slot.date)) shortagesByDate.set(slot.date, []);
    const list = shortagesByDate.get(slot.date);
    let sh = list.find((x) => x.shiftId === slot.shiftId);
    if (!sh) { sh = { shiftId: slot.shiftId, shiftName: slot.shiftName, count: 0, reasons: new Set() }; list.push(sh); }
    sh.count++;
    if (item.reason) sh.reasons.add(item.reason);
  });
  const firstDay = parseDate(dates[0]);
  let weekStart = addDays(firstDay, -firstDay.getDay());
  const lastDay = parseDate(dates[dates.length - 1]);
  const weeks = [];
  while (weekStart <= lastDay) { weeks.push(Array.from({ length: 7 }, (_, i) => isoDate(addDays(weekStart, i)))); weekStart = addDays(weekStart, 7); }


  return (
    <Panel
      id="resultSection"
      className="no-print"
      title="班表"
      sub={`必要班位 ${coveredReq}／${required.length} 已排${optional.length ? `，短班排了 ${optional.filter((s) => covered.has(s.id)).length} 天` : ""}。點任何一格可以自己改。`}
      actions={<>
        {result.edited && <button className="btn" onClick={onRestore}>還原系統排班</button>}
        <button className="btn" onClick={onExcel}><IconDownload />下載 Excel</button>
        <button className="btn" onClick={onCsv}><IconDownload />CSV</button>
        <button className="btn" onClick={onBackup}><IconSave />備份設定</button>
        <button className="btn btn-primary" onClick={() => window.print()}><IconPrinter />列印班表</button>
      </>}
    >
      {(unfilled > 0 || extendedCount > 0 || implicitDays.length > 0 || avoidCount > 0) && (
        <ul className="mb-6 grid list-none gap-2 p-0 text-[0.95rem]">
          {unfilled > 0 && <li className="rounded-xl bg-[#fbeaec] px-4 py-3 font-semibold text-[#a3283b]">還有 {unfilled} 個班位排不到人，原因寫在每週最下面的「人力缺額」。可以調整大家能上的日子，或直接點格子補人。</li>}
          {extendedCount > 0 && <li className="rounded-xl bg-[#e3ecff] px-4 py-3 text-[#1b4fb8]">{extendedCount} 天只有一個人能上，已經延長成全天班（藍色格子）。</li>}
          {implicitDays.length > 0 && <li className="rounded-xl bg-[#fdf6dc] px-4 py-3 text-[#7a5a00]">{implicitDays.join("、")} 日由短班開店，另一個人上 12 點的班就好。</li>}
          {avoidCount > 0 && <li className="rounded-xl bg-[#fdf1e4] px-4 py-3 text-[#8a4b2a]">有 {avoidCount} 天排在有人畫了 △ 希望休的日子（黃框格子），當天人手不夠才這樣排。</li>}
        </ul>
      )}

      <div className="legend mb-4 flex flex-wrap items-center gap-2 text-[0.82rem] text-dim">
        <span className="s-kc11">早班</span><span className="s-kc12">晚班</span><span className="s-kc1116">短班</span><span className="extended">全天班</span><span className="s-custom">其他時間</span>
        <span className="ml-2">紅色日期是紅字；虛線框是手動改過的；PT 的 X 是沒勾可上班。</span>
      </div>

      <div className="grid gap-5">
        {weeks.map((weekDates) => (
          <div key={weekDates[0]} className="table-wrap rota">
            <table className="schedule-table">
              <thead>
                <tr><th>Name</th>{WEEKDAYS.map((d) => <th key={d}>{d}</th>)}</tr>
                <tr className="date-row"><th>Name</th>{weekDates.map((date) => {
                  const d = parseDate(date); const outside = date.slice(0, 7) !== month;
                  return <th key={date} className={outside ? "outside" : redSet.has(date) ? "red" : ""}>{d.getMonth() + 1}/{d.getDate()}</th>;
                })}</tr>
              </thead>
              <tbody>
                {state.staff.map((person) => {
                  const available = new Set(personAvailabilityDates(person, month));
                  const mustOff = new Set(personMustOffDates(person, month));
                  const preferredOff = new Set(personPreferredOffDates(person, month));
                  return (
                    <tr key={person.id}>
                      <th scope="row" className="staff-name">{person.name}</th>
                      {weekDates.map((date) => {
                        const inside = date.slice(0, 7) === month;
                        const shifts = (assignmentMap.get(person.id + "|" + date) || []);
                        let content = null;
                        if (inside && shifts.length) {
                          content = (
                            <div className="grid justify-items-center gap-1">
                              {shifts.map((slot) => (
                                <span key={slot.id} className={"work " + (slot.extended ? "extended" : "s-" + slot.shiftId) + (preferredOff.has(date) ? " requested" : "") + (slot.manual ? " manual" : "")}>
                                  <strong>{slot.shiftName}</strong>
                                  <small>{slot.start}–{slot.end}</small>
                                  {preferredOff.has(date) && <em>△ 希望休</em>}
                                  {slot.noBreak && <em className="nobreak">單人・不休息</em>}
                                </span>
                              ))}
                            </div>
                          );
                        } else if (inside && offLabels[person.id] && offLabels[person.id][date]) {
                          const lab = offLabels[person.id][date];
                          content = lab === "特休" ? <span className="leave annual">特休</span> : <span className="leave">{mustOff.has(date) && <b>X </b>}{preferredOff.has(date) && <b>△ </b>}{lab}</span>;
                        } else if (inside && mustOff.has(date)) content = <span className="off">X</span>;
                        else if (inside && preferredOff.has(date)) content = <span className="prefer">△</span>;
                        else if (inside && person.type === "正職") content = <span className="rest">休</span>;
                        else if (inside && !available.has(date)) content = <span className="off">X</span>;
                        if (!inside) return <td key={date} className="outside" />;
                        return (
                          <td key={date} className="p-0">
                            <button type="button" className="cell-btn" onClick={() => onEditCell(person.id, date)} aria-label={`調整 ${person.name} ${date} 的班`}>{content || <span className="cell-add">＋</span>}</button>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
                <tr className="shortage-row">
                  <th scope="row">人力缺額</th>
                  {weekDates.map((date) => {
                    if (date.slice(0, 7) !== month) return <td key={date} className="outside" />;
                    const items = shortagesByDate.get(date) || [];
                    return (
                      <td key={date}>
                        {items.length ? items.map((it) => (
                          <div key={it.shiftId}>
                            <span className="vacancy">{it.shiftName} 缺 {it.count} 人</span>
                            {it.reasons.size > 0 && <small className="reason">{[...it.reasons].join("；")}</small>}
                          </div>
                        )) : <span className="text-dim">—</span>}
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
          </div>
        ))}
      </div>

      <div className="mt-8 break-inside-avoid">
        <h3 className="mb-3.5 font-hand text-[1.35rem] font-bold text-ink">每個人這個月的工時</h3>
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>人員</th><th>已排工時</th><th>班數</th><th>提醒</th></tr></thead>
            <tbody>
              {!state.staff.length && <tr><td colSpan={4}>目前沒有可顯示的人員。</td></tr>}
              {state.staff.map((person) => {
                const own = result.assignments.filter((a) => a.employeeId === person.id);
                const hours = own.reduce((sum, a) => sum + a.slot.hours, 0);
                const max = Number(person.maxHours) || 0;
                const byWeek = new Map();
                own.forEach((a) => { const k = weekKey(a.slot.date); byWeek.set(k, (byWeek.get(k) || 0) + a.slot.hours); });
                let reminder = "—";
                if (!own.length) reminder = "尚未排班";
                else if ([...byWeek.values()].some((v) => v > max)) reminder = "某週超過工時上限";
                else if (personPreferredOffDates(person, month).some((d) => own.some((a) => a.slot.date === d))) reminder = "含希望休日期";
                else if (person.avoidShiftId && own.some((a) => a.slot.shiftId === person.avoidShiftId)) reminder = "含避開班別";
                const ext = own.filter((a) => a.slot.extended).length;
                if (ext) reminder = "含 " + ext + " 天全天班" + ([...byWeek.values()].some((v) => v > max) ? "，某週超過工時上限" : "");
                if (person.type === "正職" && offLabels[person.id]) {
                  const labels = Object.values(offLabels[person.id]);
                  const annualDays = labels.filter((l) => l === "特休").length;
                  reminder = "本月休 " + (labels.length - annualDays) + " 天" + (annualDays ? "＋特休 " + annualDays + " 天" : "") + (reminder === "—" ? "" : "；" + reminder);
                }
                const pct = max ? Math.min(100, (Math.max(...byWeek.values(), 0) / max) * 100) : 0;
                return (
                  <tr key={person.id}>
                    <td><span className="font-extrabold text-ink">{person.name}</span> <span className={person.type === "正職" ? "tag" : "tag tag-cyan"}>{person.type}</span></td>
                    <td>
                      <div className="flex items-center gap-3">
                        <span className="w-24 whitespace-nowrap">{hours.toFixed(1)} 小時</span>
                        <div className="no-print h-2 w-32 overflow-hidden rounded-full bg-[#e8ebe5]" title="單週最高工時／上限">
                          <div className="h-full rounded-full bg-accent" style={{ width: pct + "%" }} />
                        </div>
                      </div>
                    </td>
                    <td>{own.length} 班</td>
                    <td><span className="text-[0.88rem] text-dim">{reminder}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      <p className="mt-5 text-[0.88rem] text-dim">這是依目前輸入條件產生的建議班表，請由管理者確認需求、休息安排及適用的工作規範後再發布。</p>
    </Panel>
  );
}
