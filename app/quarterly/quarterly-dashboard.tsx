"use client";
/* eslint-disable @next/next/no-html-link-for-pages -- Sites authenticated routes need a full document navigation. */

import { useMemo, useState } from "react";
import { BookOpenCheck, CalendarDays, ClipboardPenLine, LayoutDashboard, PencilLine } from "lucide-react";
import { percentage } from "../../lib/metrics";
import { INITIAL_QUARTER, quarterLabel, validateQuarterMetrics, type QuarterMetric } from "../../lib/quarterly";

type Field = "assigned" | "meeting1" | "meeting2" | "lessonSessions" | "teachingStores";
type DraftRow = { region: QuarterMetric["region"] } & Record<Field, string>;
type Props = { initial: { metrics: QuarterMetric[]; updatedAt: string | null }; canEdit: boolean };

const fields: Field[] = ["assigned", "meeting1", "meeting2", "lessonSessions", "teachingStores"];
const quarters = Array.from({ length: 6 }, (_, index) => 2026 + index)
  .flatMap(year => [1, 2, 3, 4].map(season => `${year}-Q${season}`))
  .filter(value => value >= INITIAL_QUARTER);
const toDraft = (rows: QuarterMetric[]): DraftRow[] => rows.map(row => ({
  region: row.region,
  assigned: row.assigned === null ? "" : String(row.assigned),
  meeting1: row.meeting1 === null ? "" : String(row.meeting1),
  meeting2: row.meeting2 === null ? "" : String(row.meeting2),
  lessonSessions: row.lessonSessions === null ? "" : String(row.lessonSessions),
  teachingStores: row.teachingStores === null ? "" : String(row.teachingStores),
}));

function parseDraft(rows: DraftRow[]) {
  for (const row of rows) {
    for (const field of fields) {
      if (row[field] !== "" && !/^\d+$/.test(row[field])) {
        return { ok: false as const, message: `${row.region}的數字須為非負整數，或留空表示尚未填報。` };
      }
    }
  }
  return validateQuarterMetrics(rows.map(row => ({
    region: row.region,
    assigned: row.assigned === "" ? null : Number(row.assigned),
    meeting1: row.meeting1 === "" ? null : Number(row.meeting1),
    meeting2: row.meeting2 === "" ? null : Number(row.meeting2),
    lessonSessions: row.lessonSessions === "" ? null : Number(row.lessonSessions),
    teachingStores: row.teachingStores === "" ? null : Number(row.teachingStores),
  })));
}

function rate(part: number | null, total: number | null): string {
  return part === null || total === null ? "—" : percentage(part, total);
}

function dateLabel(value: string | null): string {
  if (!value) return "尚未填報";
  return `最後儲存：${new Intl.DateTimeFormat("zh-TW", {
    timeZone: "Asia/Taipei", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hour12: false,
  }).format(new Date(value))}`;
}

function total(rows: QuarterMetric[], field: Field) {
  const filled = rows.filter(row => row[field] !== null);
  return { value: filled.reduce((sum, row) => sum + (row[field] ?? 0), 0), filled: filled.length };
}

export default function QuarterlyDashboard({ initial, canEdit }: Props) {
  const [quarter, setQuarter] = useState(INITIAL_QUARTER);
  const [metrics, setMetrics] = useState(initial.metrics);
  const [draft, setDraft] = useState(() => toDraft(initial.metrics));
  const [updatedAt, setUpdatedAt] = useState(initial.updatedAt);
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const parsed = parseDraft(draft);
  const dirty = JSON.stringify(draft) !== JSON.stringify(toDraft(metrics));
  const summary = useMemo(() => ({
    first: total(metrics, "meeting1"),
    second: total(metrics, "meeting2"),
    lessons: total(metrics, "lessonSessions"),
  }), [metrics]);

  async function changeQuarter(next: string) {
    if (next === quarter) return;
    if (dirty && !window.confirm("目前有尚未儲存的變更。確定要切換季度嗎？")) return;
    setLoading(true);
    setNotice(null);
    try {
      const response = await fetch(`/api/quarterly?quarter=${encodeURIComponent(next)}`, { cache: "no-store" });
      const result = await response.json() as { metrics?: QuarterMetric[]; updatedAt?: string | null; error?: string };
      if (!response.ok || !result.metrics) throw new Error(result.error || "讀取季度資料失敗。");
      setQuarter(next);
      setMetrics(result.metrics);
      setDraft(toDraft(result.metrics));
      setUpdatedAt(result.updatedAt ?? null);
      setEditing(false);
    } catch (error) {
      setNotice({ kind: "error", text: error instanceof Error ? error.message : "讀取季度資料失敗。" });
    } finally { setLoading(false); }
  }

  function change(region: string, field: Field, value: string) {
    setDraft(current => current.map(row => row.region === region ? { ...row, [field]: value } : row));
    setNotice(null);
  }

  async function save() {
    if (!parsed.ok) { setNotice({ kind: "error", text: parsed.message }); return; }
    setSaving(true);
    setNotice(null);
    try {
      const response = await fetch("/api/quarterly", {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quarter, metrics: parsed.metrics }),
      });
      const result = await response.json() as { metrics?: QuarterMetric[]; updatedAt?: string; error?: string };
      if (!response.ok || !result.metrics || !result.updatedAt) throw new Error(result.error || "儲存失敗。");
      setMetrics(result.metrics);
      setDraft(toDraft(result.metrics));
      setUpdatedAt(result.updatedAt);
      setNotice({ kind: "success", text: `${quarterLabel(quarter)}的數字已儲存。` });
    } catch (error) {
      setNotice({ kind: "error", text: error instanceof Error ? error.message : "儲存失敗。" });
    } finally { setSaving(false); }
  }

  const draftNumber = (row: DraftRow, field: Field) => row[field] === "" ? null : Number(row[field]);
  const input = (row: DraftRow, field: Field, label: string) => <input
    aria-label={`${row.region}${label}`} type="number" inputMode="numeric" min="0" max="10000000" step="1"
    value={row[field]} onChange={event => change(row.region, field, event.target.value)}
  />;

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><span className="brand-mark"><BookOpenCheck size={24} /></span><span>資輔長培訓<br /><strong>Dashboard</strong></span></div>
      <nav aria-label="主選單" className="navigation">
        <a className="nav-item" href="/"><LayoutDashboard size={21} />總覽</a>
        <button type="button" className={!editing ? "nav-item active" : "nav-item"} onClick={() => setEditing(false)} aria-current={!editing ? "page" : undefined}><CalendarDays size={21} />季度會議與授課</button>
        {canEdit && <button type="button" className={editing ? "nav-item active" : "nav-item"} onClick={() => { setEditing(true); setNotice(null); }} aria-current={editing ? "page" : undefined}><PencilLine size={21} />季度數據更新</button>}
      </nav>
      <div className="sidebar-foot">六大區營業店統計</div>
    </aside>
    <main className="main-content">
      <header className="page-header">
        <div><h1>{editing ? "季度數據更新" : "季度會議與授課"}</h1><p className="quarter-subtitle">{quarterLabel(quarter)} · 六大區</p></div>
        <div className="quarter-controls"><label htmlFor="quarter-select">選擇季度</label><select id="quarter-select" value={quarter} disabled={loading || saving} onChange={event => changeQuarter(event.target.value)}>{quarters.map(value => <option key={value} value={value}>{quarterLabel(value)}</option>)}</select><span className="update-time">{loading ? "讀取中…" : dateLabel(updatedAt)}</span></div>
      </header>
      {!editing ? <>
        <section className="kpi-grid quarter-kpi" aria-label="季度摘要">
          <div className="kpi-card"><span className="kpi-icon"><CalendarDays size={31} /></span><div><strong>{summary.first.filled ? summary.first.value.toLocaleString("zh-TW") : "—"}</strong><span>第一次會議出席店數</span><small>已填報 {summary.first.filled}/6 區</small></div></div>
          <div className="kpi-card"><span className="kpi-icon"><CalendarDays size={31} /></span><div><strong>{summary.second.filled ? summary.second.value.toLocaleString("zh-TW") : "—"}</strong><span>第二次會議出席店數</span><small>已填報 {summary.second.filled}/6 區</small></div></div>
          <div className="kpi-card"><span className="kpi-icon"><ClipboardPenLine size={31} /></span><div><strong>{summary.lessons.filled ? summary.lessons.value.toLocaleString("zh-TW") : "—"}</strong><span>資輔長店內授課次數</span><small>已填報 {summary.lessons.filled}/6 區</small></div></div>
        </section>
        <section className="data-panel" aria-label="各區季度統計"><div className="table-scroll"><table className="metrics-table quarterly-table"><thead><tr>
          <th scope="col">區域</th><th scope="col">第一次會議<span>出席店數</span></th><th scope="col">出席率</th><th scope="col">第二次會議<span>出席店數</span></th><th scope="col">出席率</th><th scope="col">店內授課次數</th><th scope="col">授課率</th>
        </tr></thead><tbody>{metrics.map(row => <tr key={row.region}><th scope="row">{row.region}</th><td>{row.meeting1 ?? "—"}</td><td>{rate(row.meeting1, row.assigned)}</td><td>{row.meeting2 ?? "—"}</td><td>{rate(row.meeting2, row.assigned)}</td><td>{row.lessonSessions ?? "—"}</td><td>{rate(row.teachingStores, row.assigned)}</td></tr>)}</tbody></table></div></section>
        <p className="method-note">各次出席率＝該次出席店數 ÷ 該季已推派資輔長店數；授課率＝至少授課 1 次的店數 ÷ 該季已推派資輔長店數。「—」代表尚未填報，0 代表已填報且為零。</p>
      </> : <>
        <p className="edit-note">分別填寫兩次會議的出席店數。授課次數可包含同一店多次授課；「有授課店數」只計至少授課 1 次的店，用於計算授課率。留空表示尚未填報，填 0 表示已填報且為零。</p>
        <section className="data-panel edit-panel" aria-label="編輯季度統計"><div className="table-scroll"><table className="metrics-table quarter-edit-table"><thead><tr>
          <th scope="col">區域</th><th scope="col">該季已推派店數</th><th scope="col">第一次出席店數</th><th scope="col">出席率</th><th scope="col">第二次出席店數</th><th scope="col">出席率</th><th scope="col">授課次數</th><th scope="col">有授課店數</th><th scope="col">授課率</th>
        </tr></thead><tbody>{draft.map(row => <tr key={row.region}><th scope="row">{row.region}</th><td>{input(row, "assigned", "該季已推派店數")}</td><td>{input(row, "meeting1", "第一次會議出席店數")}</td><td className="computed">{rate(draftNumber(row, "meeting1"), draftNumber(row, "assigned"))}</td><td>{input(row, "meeting2", "第二次會議出席店數")}</td><td className="computed">{rate(draftNumber(row, "meeting2"), draftNumber(row, "assigned"))}</td><td>{input(row, "lessonSessions", "授課次數")}</td><td>{input(row, "teachingStores", "有授課店數")}</td><td className="computed">{rate(draftNumber(row, "teachingStores"), draftNumber(row, "assigned"))}</td></tr>)}</tbody></table></div></section>
        {!parsed.ok && <p className="validation-message" role="alert">{parsed.message}</p>}
        {notice && <p className={`notice ${notice.kind}`} role="status">{notice.text}</p>}
        <div className="actions"><button type="button" className="button secondary" disabled={!dirty || saving} onClick={() => { setDraft(toDraft(metrics)); setNotice(null); }}>取消變更</button><button type="button" className="button primary" disabled={!dirty || saving || !parsed.ok} onClick={save}>{saving ? "儲存中…" : "儲存更新"}</button></div>
      </>}
      {!editing && notice && <p className={`notice ${notice.kind}`} role="status">{notice.text}</p>}
    </main>
  </div>;
}
