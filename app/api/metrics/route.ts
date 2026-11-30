import { validateMetrics } from "../../../lib/metrics";
import { saveMetrics } from "../../../lib/server-metrics";
import { isAdmin } from "../../../lib/admin";

export async function PUT(request: Request) {
  const userId = request.headers.get("oai-authenticated-user-id");
  if (!userId) {
    return Response.json({ error: "請先登入後再更新數據。" }, { status: 401 });
  }
  if (!isAdmin(userId, request.headers.get("oai-authenticated-user-email"))) {
    return Response.json({ error: "只有網站擁有者可以更新數據。" }, { status: 403 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "資料格式不正確。" }, { status: 400 });
  }
  const validated = validateMetrics((body as { metrics?: unknown } | null)?.metrics);
  if (!validated.ok) {
    return Response.json({ error: validated.message }, { status: 400 });
  }
  try {
    const updatedAt = await saveMetrics(validated.metrics);
    return Response.json({ metrics: validated.metrics, updatedAt }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "儲存失敗，請稍後再試。" }, { status: 500 });
  }
}
