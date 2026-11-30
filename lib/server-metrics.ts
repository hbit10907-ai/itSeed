import { env } from "cloudflare:workers";
import { INITIAL_METRICS, REGION_NAMES, type RegionMetric } from "./metrics";

export async function loadMetrics(): Promise<{ metrics: RegionMetric[]; updatedAt: string | null }> {
  if (!env.DB) throw new Error("D1 database unavailable");
  const result = await env.DB.prepare(
    "SELECT region, stores, assigned, completed, updated_at AS updatedAt FROM region_metrics",
  ).all<{ region: string; stores: number; assigned: number; completed: number; updatedAt: string }>();
  const saved = new Map(result.results.map(row => [row.region, row]));
  const metrics = REGION_NAMES.map(region => {
    const row = saved.get(region);
    return row ? { region, stores: row.stores, assigned: row.assigned, completed: row.completed }
      : { ...INITIAL_METRICS.find(item => item.region === region)! };
  });
  const updatedAt = result.results.reduce<string | null>((latest, row) =>
    !latest || row.updatedAt > latest ? row.updatedAt : latest, null);
  return { metrics, updatedAt };
}

export async function saveMetrics(metrics: RegionMetric[]): Promise<string> {
  if (!env.DB) throw new Error("D1 database unavailable");
  const updatedAt = new Date().toISOString();
  await env.DB.batch(metrics.map(row => env.DB!.prepare(
    "INSERT INTO region_metrics (region, stores, assigned, completed, updated_at) VALUES (?, ?, ?, ?, ?) " +
    "ON CONFLICT(region) DO UPDATE SET stores = excluded.stores, assigned = excluded.assigned, " +
    "completed = excluded.completed, updated_at = excluded.updated_at",
  ).bind(row.region, row.stores, row.assigned, row.completed, updatedAt)));
  return updatedAt;
}
