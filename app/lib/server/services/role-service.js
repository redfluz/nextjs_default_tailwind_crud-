import { activityRepository } from "../repositories/activity-repository.js";
import { authRepository } from "../repositories/auth-repository.js";
import { roleRepository } from "../repositories/role-repository.js";
import { userRepository } from "../repositories/user-repository.js";
import { AppError } from "../errors.js";

export function listRoles() {
  return roleRepository.listRoles();
}

export async function saveRole(input, id, actorId) {
  const name = String(input.name || "").trim();
  if (!name || name.length > 40) throw new AppError("Role name must be 1–40 characters");

  const [actorAdmin] = await authRepository.isAdmin(actorId);
  const actorIsAdmin = Boolean(actorAdmin?.is_admin);
  const [existing] = id ? await roleRepository.getRole(id) : [];
  const isAdmin = input.is_admin === undefined ? Boolean(existing?.is_admin) : Boolean(input.is_admin);

  if (!actorIsAdmin && (isAdmin || existing?.is_admin)) {
    throw new AppError("Only administrators can manage administrator roles", 403);
  }

  if (existing?.is_admin && !isAdmin) {
    const [other] = await roleRepository.hasAnotherAdminRole(id);
    if (!other?.has_another) throw new AppError("You cannot remove the last administrator role");
  }

  let savedId = id;
  try {
    if (savedId) await roleRepository.updateRole(savedId, name, isAdmin);
    else savedId = (await roleRepository.insertRole(name, isAdmin)).insertId;
  } catch {
    throw new AppError("Could not save role; names must be unique");
  }
  const event = id ? "updated" : "created";
  const [actor] = await userRepository.getUserName(actorId);
  await activityRepository.insertActivity({
    actorUserId: actorId,
    actor: actor?.name || "Unknown",
    description: event + " role " + name,
    event,
    subject: "Role #" + savedId,
  });
  return { id: savedId, name, is_admin: isAdmin };
}

export async function deleteRole(id, actorId) {
  if (!id) throw new AppError("Invalid role id");
  const [role] = await roleRepository.getRole(id);
  if (role?.is_admin) throw new AppError("You cannot delete an administrator role");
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
    actorUserId: actorId,
    actor: actor?.name || "Unknown",
    description: "deleted a role",
    event: "deleted",
    subject: "Role #" + id,
  });
}
