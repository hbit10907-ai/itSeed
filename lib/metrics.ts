export const REGION_NAMES = [
  "北區", "新北市區", "桃區", "中區", "嘉南區", "高屏區",
] as const;

export type RegionName = (typeof REGION_NAMES)[number];
export type RegionMetric = {
  region: RegionName;
  stores: number;
  assigned: number;
  completed: number;
};

export const INITIAL_METRICS: RegionMetric[] = [
  { region: "北區", stores: 153, assigned: 53, completed: 5 },
  { region: "新北市區", stores: 131, assigned: 27, completed: 6 },
  { region: "桃區", stores: 145, assigned: 74, completed: 4 },
  { region: "中區", stores: 105, assigned: 82, completed: 29 },
  { region: "嘉南區", stores: 118, assigned: 56, completed: 25 },
  { region: "高屏區", stores: 106, assigned: 55, completed: 14 },
];

export function percentage(part: number, total: number): string {
  return !Number.isFinite(part) || !Number.isFinite(total) || total === 0
    ? "—" : `${((part / total) * 100).toFixed(2)}%`;
}

export function validateMetrics(value: unknown):
  | { ok: true; metrics: RegionMetric[] }
  | { ok: false; message: string } {
  if (!Array.isArray(value) || value.length !== REGION_NAMES.length) {
    return { ok: false, message: "請填寫全部六大區的數字。" };
  }
  const metrics: RegionMetric[] = [];
  for (let i = 0; i < REGION_NAMES.length; i++) {
    const row = value[i] as Record<string, unknown> | null;
    if (!row || row.region !== REGION_NAMES[i]) {
      return { ok: false, message: "區域順序不正確，請重新載入頁面。" };
    }
    for (const field of ["stores", "assigned", "completed"] as const) {
      const number = row[field];
      if (typeof number !== "number" || !Number.isSafeInteger(number) || number < 0 || number > 10_000_000) {
        return { ok: false, message: `${row.region}的數字須為 0 到 1,000 萬的整數。` };
      }
    }
    const stores = row.stores as number;
    const assigned = row.assigned as number;
    const completed = row.completed as number;
    if (assigned > stores || completed > stores) {
      return { ok: false, message: `${row.region}的已推派或完訓店數不可大於店數。` };
    }
    metrics.push({ region: REGION_NAMES[i], stores, assigned, completed });
  }
  return { ok: true, metrics };
}
