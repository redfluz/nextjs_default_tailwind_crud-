import { listActivities } from "../services/activity-service.js";
import { json } from "../http.js";
import { requirePageAccess } from "../services/authorization-service.js";

export async function handleActivity(route, method, userId) {
  if (route !== "/activity" || method !== "GET") return null;
  await requirePageAccess(userId, route, "read");
  return json({ activities: await listActivities() });
}
