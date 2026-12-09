import { listActivities } from "../services/activity-service.js";
import { getCurrentUser } from "../services/auth-service.js";
import { json } from "../http.js";
import { requirePageAccess } from "../services/authorization-service.js";

export async function handleActivity(route, method, userId) {
  if (route !== "/activity" || method !== "GET") return null;
  await requirePageAccess(userId, route, "read");
  const user = await getCurrentUser(userId);
  return json({ activities: await listActivities(user.id, Boolean(user.is_admin)) });
}
