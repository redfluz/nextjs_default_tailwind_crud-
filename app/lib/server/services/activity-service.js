import { activityRepository } from "../repositories/activity-repository.js";

export async function listActivities(actorUserId, isAdmin) {
  const activities = await activityRepository.listActivity(actorUserId, isAdmin);
  return activities.map(({ changes_json, ...item }) => ({
    ...item,
    attribute_changes: changes_json ? JSON.parse(changes_json) : undefined,
  }));
}
