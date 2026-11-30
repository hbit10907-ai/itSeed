import { env } from "cloudflare:workers";
import { isAdminIdentity } from "./admin-identity";

export function isAdmin(userId: string | null, email: string | null): boolean {
  return isAdminIdentity(userId, email, env.ADMIN_EMAIL)
    || (process.env.NODE_ENV !== "production" && userId === "local_seedy");
}
