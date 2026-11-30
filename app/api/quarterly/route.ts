import { isAdmin } from "../../../lib/admin";
import { validQuarter, validateQuarterMetrics } from "../../../lib/quarterly";
import { loadQuarterMetrics, saveQuarterMetrics } from "../../../lib/server-quarterly";

export async function GET(request: Request) {
  if (!request.headers.get("oai-authenticated-user-id")) {
    return Response.json({ error: "請先登入。" }, { status: 401 });
  }
  const quarter = new URL(request.url).searchParams.get("quarter");
  if (!validQuarter(quarter)) {
    return Response.json({ error: "季度格式不正確。" }, { status: 400 });
  }
  try {
    return Response.json(await loadQuarterMetrics(quarter), { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "讀取季度資料失敗。" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const userId = request.headers.get("oai-authenticated-user-id");
  if (!userId) return Response.json({ error: "請先登入。" }, { status: 401 });
  if (!isAdmin(userId, request.headers.get("oai-authenticated-user-email"))) return Response.json({ error: "只有網站擁有者可以更新數據。" }, { status: 403 });
  let body: { quarter?: unknown; metrics?: unknown };
  try { body = await request.json(); }
  catch { return Response.json({ error: "資料格式不正確。" }, { status: 400 }); }
  if (!validQuarter(body?.quarter)) {
    return Response.json({ error: "季度格式不正確。" }, { status: 400 });
  }
  const validated = validateQuarterMetrics(body.metrics);
  if (!validated.ok) return Response.json({ error: validated.message }, { status: 400 });
  try {
    const updatedAt = await saveQuarterMetrics(body.quarter, validated.metrics);
    return Response.json({ metrics: validated.metrics, updatedAt }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "儲存失敗，請稍後再試。" }, { status: 500 });
  }
}
