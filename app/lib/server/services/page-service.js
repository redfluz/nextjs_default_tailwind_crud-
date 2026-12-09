import { activityRepository } from "../repositories/activity-repository.js";
import { pageRepository } from "../repositories/page-repository.js";
import { userRepository } from "../repositories/user-repository.js";
import { AppError } from "../errors.js";

export function listPages() {
  return pageRepository.listPages();
}

export async function savePage(input, id, actorId) {
  const name = String(input.name || "").trim();
  const routePath = String(input.route_path || "");
  if (!name || !routePath.startsWith("/")) {
    throw new AppError("Provide a name and an app path starting with /");
  }
  const icon = input.icon || "layout-list";
  const order = Number(input.order || 0);
  let savedId = id;
  try {
    if (savedId) await pageRepository.updatePage({ id: savedId, name, routePath, icon, order });
    else savedId = (await pageRepository.insertPage({ name, routePath, icon, order })).insertId;
  } catch {
    throw new AppError("Could not save page; the path may already be in use");
  }
  const event = id ? "updated" : "created";
  const [actor] = await userRepository.getUserName(actorId);
  await activityRepository.insertActivity({
    actorUserId: actorId,
    actor: actor?.name || "Unknown",
    description: event + " page " + name,
    event,
    subject: "Page #" + savedId,
  });
  return { id: savedId, name, route_path: routePath, icon, order };
}

export async function deletePage(id, actorId) {
  if (!id) throw new AppError("Invalid page id");
  await pageRepository.deletePage(id);
  const [actor] = await userRepository.getUserName(actorId);
  await activityRepository.insertActivity({
    actorUserId: actorId,
    actor: actor?.name || "Unknown",
    description: "deleted a page",
    event: "deleted",
    subject: "Page #" + id,
  });
}
