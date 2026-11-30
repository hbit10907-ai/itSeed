"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { BookOpenCheck, CalendarDays, LayoutDashboard, PencilLine, Store, UsersRound } from "lucide-react";
import { percentage, validateMetrics, type RegionMetric } from "../lib/metrics";

type Props = { initial: { metrics: RegionMetric[]; updatedAt: string | null }; canEdit: boolean };
type NumericField = "stores" | "assigned" | "completed";
type DraftRow = { region: RegionMetric["region"]; stores: string; assigned: string; completed: string };

const toDraft = (rows: RegionMetric[]): DraftRow[] => rows.map(row => ({
  region: row.region,
  stores: String(row.stores),
  assigned: String(row.assigned),
  completed: String(row.completed),
}));

function parseDraft(draft: DraftRow[]) {
  for (const row of draft) {
    for (const field of ["stores", "assigned", "completed"] as const) {
      if (!/^\d+$/.test(row[field])) {
        return { ok: false as const, message: `${row.region}的數字須為非負整數。` };
      }
    }
  }
  return validateMetrics(draft.map(row => ({
    region: row.region,
    stores: Number(row.stores),
    assigned: Number(row.assigned),
    completed: Number(row.completed),
  })));
}

function lastUpdated(value: string | null) {
  if (!value) return "初始資料 · 2026/11/30";
  return `最後儲存：${new Intl.DateTimeFormat("zh-TW", {
    timeZone: "Asia/Taipei", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hour12: false,
  }).format(new Date(value))}`;
}

function Ratio({ part, total }: { part: number; total: number }) {
  const width = total > 0 ? Math.max(0, Math.min(100, part / total * 100)) : 0;
  return (
    <div className="ratio">
      <span className="ratio-track" aria-hidden="true"><span style={{ width: `${width}%` }} /></span>
      <span className="ratio-number">{percentage(part, total)}</span>
    </div>
  );
}

export default function Dashboard({ initial, canEdit }: Props) {
  const [mode, setMode] = useState<"overview" | "edit">("overview");
  const [metrics, setMetrics] = useState(initial.metrics);
  const [draft, setDraft] = useState<DraftRow[]>(() => toDraft(initial.metrics));
  const [updatedAt, setUpdatedAt] = useState(initial.updatedAt);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const totals = useMemo(() => metrics.reduce((sum, row) => ({
    stores: sum.stores + row.stores,
    assigned: sum.assigned + row.assigned,
    completed: sum.completed + row.completed,
  }), { stores: 0, assigned: 0, completed: 0 }), [metrics]);
  const parsed = parseDraft(draft);
  const dirty = JSON.stringify(draft) !== JSON.stringify(toDraft(metrics));

  function choose(next: "overview" | "edit") {
    setMode(next);
    setNotice(null);
  }

  function change(region: string, field: NumericField, value: string) {
    setDraft(current => current.map(row => row.region === region ? { ...row, [field]: value } : row));
    setNotice(null);
  }

  async function save() {
    if (!parsed.ok) { setNotice({ kind: "error", text: parsed.message }); return; }
    setSaving(true);
    setNotice(null);
    try {
      const response = await fetch("/api/metrics", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ metrics: parsed.metrics }),
      });
      const result = await response.json() as { metrics?: RegionMetric[]; updatedAt?: string; error?: string };
      if (!response.ok || !result.metrics || !result.updatedAt) {
        throw new Error(result.error || "儲存失敗，請稍後再試。");
      }
      setMetrics(result.metrics);
      setDraft(toDraft(result.metrics));
      setUpdatedAt(result.updatedAt);
      setNotice({ kind: "success", text: "數字已儲存，總覽已同步更新。" });
    } catch (error) {
      setNotice({ kind: "error", text: error instanceof Error ? error.message : "儲存失敗，請稍後再試。" });
    } finally {
      setSaving(false);
    }
  }

  const numeric = (row: DraftRow, field: NumericField) => /^\d+$/.test(row[field]) ? Number(row[field]) : NaN;
  const rowInvalid = (row: DraftRow) => {
    const stores = numeric(row, "stores");
    const assigned = numeric(row, "assigned");
    const completed = numeric(row, "completed");
    return Number.isFinite(stores) && (assigned > stores || completed > stores);
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-mark"><BookOpenCheck size={24} /></span><span>資輔長培訓<br /><strong>Dashboard</strong></span></div>
        <nav aria-label="主選單" className="navigation">
          <button type="button" className={mode === "overview" ? "nav-item active" : "nav-item"} onClick={() => choose("overview")} aria-current={mode === "overview" ? "page" : undefined}><LayoutDashboard size={21} />總覽</button>
          <Link className="nav-item" href="/quarterly"><CalendarDays size={21} />季度會議與授課</Link>
          {canEdit && <button type="button" className={mode === "edit" ? "nav-item active" : "nav-item"} onClick={() => choose("edit")} aria-current={mode === "edit" ? "page" : undefined}><PencilLine size={21} />數據更新</button>}
        </nav>
        <div className="sidebar-foot">六大區營業店統計</div>
      </aside>

      <main className="main-content">
        <header className="page-header">
          <h1>{mode === "overview" ? "資輔長培訓 Dashboard" : "數據更新"}</h1>
          <span className="update-time">{lastUpdated(updatedAt)}</span>
        </header>

        {mode === "overview" ? <>
          <section className="kpi-grid" aria-label="全機構摘要">
            <div className="kpi-card"><span className="kpi-icon"><Store size={31} strokeWidth={2} /></span><div><strong>{totals.stores.toLocaleString("zh-TW")}</strong><span>機構營業店數</span></div></div>
            <div className="kpi-card"><span className="kpi-icon"><UsersRound size={31} strokeWidth={2} /></span><div><strong>{totals.assigned.toLocaleString("zh-TW")}</strong><span>已推派資輔長</span></div></div>
            <div className="kpi-card"><span className="kpi-icon"><BookOpenCheck size={31} strokeWidth={2} /></span><div><strong>{totals.completed.toLocaleString("zh-TW")}</strong><span>資輔長已完訓</span></div></div>
          </section>
          <section className="data-panel" aria-label="六大區統計">
            <div className="table-scroll"><table className="metrics-table"><thead><tr>
              <th scope="col">區域</th><th scope="col">店數</th><th scope="col">已推派資輔長店數<span>有資輔長店數</span></th><th scope="col">推派比例</th><th scope="col">基礎課完訓店</th><th scope="col">完訓店比例</th>
            </tr></thead><tbody>{metrics.map(row => <tr key={row.region}>
              <th scope="row">{row.region}</th><td>{row.stores.toLocaleString("zh-TW")}</td><td>{row.assigned.toLocaleString("zh-TW")}</td><td><Ratio part={row.assigned} total={row.stores} /></td><td>{row.completed.toLocaleString("zh-TW")}</td><td><Ratio part={row.completed} total={row.stores} /></td>
            </tr>)}</tbody></table></div>
          </section>
          <p className="method-note">推派比例與完訓店比例，皆以各區店數為分母計算。</p>
        </> : <>
          <p className="edit-note">請更新各區店數、已推派店數與基礎課完訓店數。比例以店數為分母，自動計算。</p>
          <section className="data-panel edit-panel" aria-label="編輯六大區統計">
            <div className="table-scroll"><table className="metrics-table edit-table"><thead><tr>
              <th scope="col">區域</th><th scope="col">店數</th><th scope="col">已推派資輔長店數</th><th scope="col">推派比例</th><th scope="col">基礎課完訓店</th><th scope="col">完訓店比例</th>
            </tr></thead><tbody>{draft.map(row => <tr key={row.region} className={rowInvalid(row) ? "invalid-row" : undefined}>
              <th scope="row">{row.region}</th>
              {(["stores", "assigned"] as const).map(field => <td key={field}><input aria-label={`${row.region}${field === "stores" ? "店數" : "已推派資輔長店數"}`} type="number" inputMode="numeric" min="0" max="10000000" step="1" value={row[field]} onChange={event => change(row.region, field, event.target.value)} /></td>)}
              <td className="computed">{percentage(numeric(row, "assigned"), numeric(row, "stores"))}</td>
              <td><input aria-label={`${row.region}基礎課完訓店`} type="number" inputMode="numeric" min="0" max="10000000" step="1" value={row.completed} onChange={event => change(row.region, "completed", event.target.value)} /></td>
              <td className="computed">{percentage(numeric(row, "completed"), numeric(row, "stores"))}</td>
            </tr>)}</tbody></table></div>
          </section>
          {!parsed.ok && <p className="validation-message" role="alert">{parsed.message}</p>}
          {notice && <p className={`notice ${notice.kind}`} role="status">{notice.text}</p>}
          <div className="actions">
            <button type="button" className="button secondary" onClick={() => { setDraft(toDraft(metrics)); setNotice(null); }} disabled={!dirty || saving}>取消變更</button>
            <button type="button" className="button primary" onClick={save} disabled={!dirty || saving || !parsed.ok}>{saving ? "儲存中…" : "儲存更新"}</button>
          </div>
        </>}
      </main>
    </div>
  );
}
