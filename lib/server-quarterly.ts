import { env } from "cloudflare:workers";
import { REGION_NAMES } from "./metrics";
import { INITIAL_QUARTER, type QuarterMetric } from "./quarterly";
import { loadMetrics } from "./server-metrics";

export async function loadQuarterMetrics(quarter: string): Promise<{ metrics: QuarterMetric[]; updatedAt: string | null }> {
  if (!env.DB) throw new Error("D1 database unavailable");
  const result = await env.DB.prepare(
    "SELECT region, assigned, meeting_1 AS meeting1, meeting_2 AS meeting2, lesson_sessions AS lessonSessions, teaching_stores AS teachingStores, updated_at AS updatedAt FROM quarter_metrics WHERE quarter = ?",
  ).bind(quarter).all<QuarterMetric & { updatedAt: string }>();
  const saved = new Map(result.results.map(row => [row.region, row]));
  const current = quarter === INITIAL_QUARTER ? await loadMetrics() : null;
  const metrics = REGION_NAMES.map(region => {
    const row = saved.get(region);
    if (row) return {
      region, assigned: row.assigned, meeting1: row.meeting1, meeting2: row.meeting2,
      lessonSessions: row.lessonSessions, teachingStores: row.teachingStores,
    };
    return {
      region,
      assigned: current?.metrics.find(item => item.region === region)?.assigned ?? null,
      meeting1: null, meeting2: null, lessonSessions: null, teachingStores: null,
    };
  });
  const updatedAt = result.results.reduce<string | null>((latest, row) =>
    !latest || row.updatedAt > latest ? row.updatedAt : latest, null);
  return { metrics, updatedAt };
}

export async function saveQuarterMetrics(quarter: string, metrics: QuarterMetric[]): Promise<string> {
  if (!env.DB) throw new Error("D1 database unavailable");
  const updatedAt = new Date().toISOString();
  await env.DB.batch(metrics.map(row => env.DB!.prepare(
    "INSERT INTO quarter_metrics (quarter, region, assigned, meeting_1, meeting_2, lesson_sessions, teaching_stores, updated_at) " +
    "VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(quarter, region) DO UPDATE SET assigned = excluded.assigned, " +
    "meeting_1 = excluded.meeting_1, meeting_2 = excluded.meeting_2, lesson_sessions = excluded.lesson_sessions, " +
    "teaching_stores = excluded.teaching_stores, updated_at = excluded.updated_at",
  ).bind(quarter, row.region, row.assigned, row.meeting1, row.meeting2, row.lessonSessions, row.teachingStores, updatedAt)));
  return updatedAt;
}
