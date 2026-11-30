import { requireChatGPTUser } from "./chatgpt-auth";
import { loadMetrics } from "../lib/server-metrics";
import Dashboard from "./dashboard";
import { isAdmin } from "../lib/admin";

export const dynamic = "force-dynamic";

export default async function Home() {
  const user = await requireChatGPTUser("/");
  const initial = await loadMetrics();
  return <Dashboard initial={initial} canEdit={isAdmin(user.userId, user.email)} />;
}
