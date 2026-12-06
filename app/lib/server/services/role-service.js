import { activityRepository } from "../repositories/activity-repository.js";
import { roleRepository } from "../repositories/role-repository.js";
import { userRepository } from "../repositories/user-repository.js";
import { AppError } from "../errors.js";

export function listRoles() {
  return roleRepository.listRoles();
}

export async function saveRole(input, id, actorId) {
  const name = String(input.name || "").trim();
  if (!name || name.length > 40) throw new AppError("Role name must be 1–40 characters");
  let savedId = id;
  try {
    if (savedId) await roleRepository.updateRole(savedId, name);
    else savedId = (await roleRepository.insertRole(name)).insertId;
  } catch {
    throw new AppError("Could not save role; names must be unique");
  }
  const event = id ? "updated" : "created";
  const [actor] = await userRepository.getUserName(actorId);
  await activityRepository.insertActivity({
    actor: actor?.name || "Unknown",
    description: event + " role " + name,
    event,
    subject: "Role #" + savedId,
  });
  return { id: savedId, name };
}

export async function deleteRole(id, actorId) {
  if (!id) throw new AppError("Invalid role id");
  try {
    await roleRepository.deleteRole(id);
  } catch (error) {
    if (error.code === "ER_ROW_IS_REFERENCED_2" || error.code === "ER_ROW_IS_REFERENCED") {
      throw new AppError("Cannot delete a role while users are assigned to it");
    }
    throw error;
  }
  const [actor] = await userRepository.getUserName(actorId);
  await activityRepository.insertActivity({
    actor: actor?.name || "Unknown",
    description: "deleted a role",
    event: "deleted",
    subject: "Role #" + id,
  });
}
