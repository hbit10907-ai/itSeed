import { requireChatGPTUser } from "../chatgpt-auth";
import { isAdmin } from "../../lib/admin";
import { INITIAL_QUARTER } from "../../lib/quarterly";
import { loadQuarterMetrics } from "../../lib/server-quarterly";
import QuarterlyDashboard from "./quarterly-dashboard";

export const dynamic = "force-dynamic";

export default async function QuarterlyPage() {
  const user = await requireChatGPTUser("/quarterly");
  const initial = await loadQuarterMetrics(INITIAL_QUARTER);
  return <QuarterlyDashboard initial={initial} canEdit={isAdmin(user.userId, user.email)} />;
}
