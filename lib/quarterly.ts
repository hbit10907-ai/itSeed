import { REGION_NAMES, type RegionName } from "./metrics";

export type QuarterMetric = {
  region: RegionName;
  assigned: number | null;
  meeting1: number | null;
  meeting2: number | null;
  lessonSessions: number | null;
  teachingStores: number | null;
};

export const INITIAL_QUARTER = "2026-Q4";

export function validQuarter(value: unknown): value is string {
  return typeof value === "string" && /^20\d{2}-Q[1-4]$/.test(value);
}

export function quarterLabel(quarter: string): string {
  const [year, season] = quarter.split("-Q");
  return `${year} 年第 ${season} 季`;
}

export function validateQuarterMetrics(value: unknown):
  | { ok: true; metrics: QuarterMetric[] }
  | { ok: false; message: string } {
  if (!Array.isArray(value) || value.length !== REGION_NAMES.length) {
    return { ok: false, message: "請填寫全部六大區的資料。" };
  }
  const metrics: QuarterMetric[] = [];
  for (let index = 0; index < REGION_NAMES.length; index++) {
    const row = value[index] as Record<string, unknown> | null;
    const region = REGION_NAMES[index];
    if (!row || row.region !== region) {
      return { ok: false, message: "區域順序不正確，請重新載入頁面。" };
    }
    for (const field of ["assigned", "meeting1", "meeting2", "lessonSessions", "teachingStores"] as const) {
      const number = row[field];
      if (number !== null && (typeof number !== "number" || !Number.isSafeInteger(number) || number < 0 || number > 10_000_000)) {
        return { ok: false, message: `${region}的數字須為非負整數，或留空表示尚未填報。` };
      }
    }
    const assigned = row.assigned as number | null;
    const meeting1 = row.meeting1 as number | null;
    const meeting2 = row.meeting2 as number | null;
    const lessonSessions = row.lessonSessions as number | null;
    const teachingStores = row.teachingStores as number | null;
    if (assigned !== null && [meeting1, meeting2, teachingStores].some(number => number !== null && number > assigned)) {
      return { ok: false, message: `${region}的出席或授課店數不可大於該季已推派店數。` };
    }
    if (teachingStores !== null && lessonSessions !== null && teachingStores > lessonSessions) {
      return { ok: false, message: `${region}的授課店數不可大於授課次數。` };
    }
    if ([meeting1, meeting2, teachingStores].some(number => number !== null) && assigned === null) {
      return { ok: false, message: `${region}請先填寫該季已推派店數，才能計算比例。` };
    }
    if (teachingStores !== null && lessonSessions === null) {
      return { ok: false, message: `${region}請先填寫授課次數。` };
    }
    metrics.push({ region, assigned, meeting1, meeting2, lessonSessions, teachingStores });
  }
  return { ok: true, metrics };
}
