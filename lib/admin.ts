const ADMIN_USER_ID = "eb384393-3e1a-48bb-b1ba-56002a990a8a";

export function isAdmin(userId: string | null): boolean {
  return !!userId && (userId === ADMIN_USER_ID || (process.env.NODE_ENV !== "production" && userId === "local_seedy"));
}
