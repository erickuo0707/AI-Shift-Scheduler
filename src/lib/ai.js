// AI 助手：把目前資料整理成精簡 context 送到中繼站，並把 AI 提出的變更套用回 state
import { CUSTOM, FULL_DAY, OFF, applyManualEdit, monthDates, personAnnualLeaveDates, personAvailabilityDates, personMustOffDates, personPreferredOffDates, redDates } from "./scheduler";

// 部署完中繼站後填入網址（例如 https://shift-ai.xxx.workers.dev），同事打開網站就能直接用
const DEFAULT_ENDPOINT = "";
const KEY_ENDPOINT = "shiftwell.ai.endpoint";
const KEY_CODE = "shiftwell.ai.code";

const read = (k) => { try { return localStorage.getItem(k) || ""; } catch { return ""; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* 無法儲存時略過 */ } };
export const aiSettings = {
  endpoint: () => read(KEY_ENDPOINT) || import.meta.env.VITE_AI_ENDPOINT || DEFAULT_ENDPOINT,
  hasDefaultEndpoint: () => !!(import.meta.env.VITE_AI_ENDPOINT || DEFAULT_ENDPOINT),
  code: () => read(KEY_CODE),
  save: ({ endpoint, code }) => { if (endpoint !== undefined) write(KEY_ENDPOINT, endpoint.trim().replace(/\/+$/, "")); if (code !== undefined) write(KEY_CODE, code.trim()); },
};

const day = (d) => Number(d.slice(-2));

export function buildContext(state) {
  const month = state.settings.month;
  const shiftName = (id) => (state.shifts.find((s) => s.id === id) || {}).name || id;
  const staff = state.staff.map((p) => {
    const base = { name: p.name, type: p.type, lead: !!p.lead, shifts: (Array.isArray(p.allowedShiftIds) ? p.allowedShiftIds : state.shifts.map((s) => s.id)).map(shiftName) };
    if (p.type === "正職") return { ...base, mustOff: personMustOffDates(p, month).map(day), preferOff: personPreferredOffDates(p, month).map(day), annual: personAnnualLeaveDates(p, month).map(day) };
    return { ...base, availableDays: personAvailabilityDates(p, month).map(day) };
  });
  const ctx = {
    month,
    daysInMonth: monthDates(month).length,
    redDays: redDates(state.settings, month).map(day),
    shifts: state.shifts.map((s) => `${s.name} ${s.start}-${s.end}${s.optional ? "（選填）" : ""}`),
    staff,
  };
  const r = state.result;
  if (r) {
    const byDate = {};
    r.assignments.forEach((a) => {
      const p = state.staff.find((x) => x.id === a.employeeId);
      (byDate[day(a.slot.date)] ||= []).push(`${p ? p.name : "?"}:${a.slot.shiftName} ${a.slot.start}-${a.slot.end}`);
    });
    ctx.schedule = byDate;
    ctx.shortages = (r.shortages || []).map((s) => { const slot = r.slots.find((x) => x.id === s.slotId); return slot ? `${day(slot.date)}日 ${slot.shiftName}：${s.reason}` : s.reason; });
  }
  return ctx;
}

export async function askAI({ message, history, state }) {
  const endpoint = aiSettings.endpoint();
  if (!endpoint) throw new Error("還沒設定 AI 中繼站網址");
  const res = await fetch(endpoint + "/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Access-Code": aiSettings.code() },
    body: JSON.stringify({ message, history, context: buildContext(state) }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `連線失敗（${res.status}）`);
  return { reply: data.reply || "", actions: Array.isArray(data.actions) ? data.actions : [] };
}

// ===== 把 AI 的提議變成可讀的說明，並套用 =====
const findPerson = (state, name) => {
  const n = String(name || "").trim();
  return state.staff.find((p) => p.name === n) || state.staff.find((p) => p.name.includes(n) || n.includes(p.name));
};
const cleanDates = (state, dates) => {
  const valid = new Set(monthDates(state.settings.month));
  return [...new Set((Array.isArray(dates) ? dates : []).map(String).filter((d) => valid.has(d)))].sort();
};
const fmt = (dates) => dates.map(day).join("、") + " 日";
const LEAVE = { must: "X 必休", prefer: "△ 希望休", annual: "特休", clear: "取消休假標記" };
const SHIFT_CHOICE = { 早班: "kc11", 晚班: "kc12", 短班: "kc1116", 全天班: FULL_DAY, 休: OFF, 其他: CUSTOM };

// 回傳 { text, error }，error 表示這個提議無法套用
export function describeAction(state, a) {
  const args = a.args || {};
  if (a.name === "generate_schedule") return { text: "重新生成這個月的班表" };
  const p = findPerson(state, args.person);
  if (!p) return { text: `找不到「${args.person || "?"}」`, error: true };
  if (a.name === "set_availability") {
    const dates = cleanDates(state, args.dates);
    if (p.type === "正職") return { text: `${p.name} 是正職，要用休假標記`, error: true };
    if (!dates.length) return { text: `${p.name}：日期不在這個月`, error: true };
    const verb = args.mode === "remove" ? "改成不能上班" : args.mode === "replace" ? "這個月只能上" : "加入可上班";
    return { text: `${p.name}：${fmt(dates)}${verb}` };
  }
  if (a.name === "set_fulltime_leave") {
    const dates = cleanDates(state, args.dates);
    if (p.type !== "正職") return { text: `${p.name} 是 PT，要用可上班日期`, error: true };
    if (!dates.length) return { text: `${p.name}：日期不在這個月`, error: true };
    return { text: `${p.name}：${fmt(dates)}標成${LEAVE[args.kind] || args.kind}` };
  }
  if (a.name === "edit_shift") {
    if (!state.result) return { text: "還沒有班表，要先生成才能改班", error: true };
    const [d] = cleanDates(state, [args.date]);
    if (!d) return { text: `${p.name}：日期不在這個月`, error: true };
    if (!SHIFT_CHOICE[args.shift]) return { text: `不認得「${args.shift}」`, error: true };
    if (args.shift === "其他" && !(args.start && args.end)) return { text: `${p.name} ${day(d)} 日：自訂時間沒有起訖`, error: true };
    return { text: `${p.name} ${day(d)} 日改成${args.shift === "其他" ? `${args.start}–${args.end}` : args.shift}` };
  }
  return { text: `不支援的動作：${a.name}`, error: true };
}

const setList = (byMonth, month, list) => ({ ...(byMonth || {}), [month]: list });

// 套用一組提議；回傳 { state, generate }（generate=true 代表要接著重新生成）
export function applyActions(state, actions) {
  let next = structuredClone(state);
  const month = next.settings.month;
  let dataChanged = false;
  let generate = false;
  for (const a of actions) {
    const args = a.args || {};
    if (describeAction(next, a).error) continue;
    if (a.name === "generate_schedule") { generate = true; continue; }
    const p = findPerson(next, args.person);
    if (a.name === "set_availability") {
      const dates = cleanDates(next, args.dates);
      const cur = new Set(personAvailabilityDates(p, month));
      if (args.mode === "replace") cur.clear();
      dates.forEach((d) => (args.mode === "remove" ? cur.delete(d) : cur.add(d)));
      p.availabilityByMonth = setList(p.availabilityByMonth, month, [...cur].sort());
      dataChanged = true;
    } else if (a.name === "set_fulltime_leave") {
      const dates = new Set(cleanDates(next, args.dates));
      const strip = (list) => list.filter((d) => !dates.has(d));
      const must = strip(personMustOffDates(p, month));
      const prefer = strip(personPreferredOffDates(p, month));
      const annual = strip(personAnnualLeaveDates(p, month));
      const add = [...dates];
      if (args.kind === "must") must.push(...add);
      if (args.kind === "prefer") prefer.push(...add);
      if (args.kind === "annual") annual.push(...add);
      p.requestedOffByMonth = setList(p.requestedOffByMonth, month, must.sort());
      p.preferredOffByMonth = setList(p.preferredOffByMonth, month, prefer.sort());
      p.annualLeaveByMonth = setList(p.annualLeaveByMonth, month, annual.sort());
      dataChanged = true;
    } else if (a.name === "edit_shift" && next.result) {
      const [d] = cleanDates(next, [args.date]);
      const choice = SHIFT_CHOICE[args.shift];
      next = { ...next, result: applyManualEdit(next, p.id, d, choice, choice === CUSTOM ? { start: args.start, end: args.end } : undefined) };
    }
  }
  if (dataChanged) next.result = null; // 資料變了，舊班表失效
  return { state: next, generate };
}
