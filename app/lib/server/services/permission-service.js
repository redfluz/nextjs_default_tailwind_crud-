import { activityRepository } from "../repositories/activity-repository.js";
import { authRepository } from "../repositories/auth-repository.js";
import { permissionRepository } from "../repositories/permission-repository.js";
import { roleRepository } from "../repositories/role-repository.js";
import { userRepository } from "../repositories/user-repository.js";
import { AppError } from "../errors.js";

export async function permissionGrid() {
  const { roles, pages, permissions } = await permissionRepository.getPermissionGrid();
  return roles.map(role => ({
    role_id: role.id,
    role_name: role.name,
    pages: pages.map(page => {
      const permission = permissions.find(row => row.role_id === role.id && row.page_id === page.id);
      return {
        page_id: page.id,
        page_name: page.name,
        can_read: !!permission?.can_read,
        can_add: !!permission?.can_add,
        can_update: !!permission?.can_update,
        can_remove: !!permission?.can_remove,
      };
    }),
  }));
}

export async function savePermissions(input, actorId) {
  const roleId = Number(input.role_id);
  if (!Number.isSafeInteger(roleId) || roleId < 1) throw new AppError("Choose a role");
  const permissions = Object.entries(input.pages || {}).map(([key, value]) => {
    const pageId = Number(key);
    if (!Number.isSafeInteger(pageId) || pageId < 1) throw new AppError("Invalid page permission");
    return [pageId, {
      can_read: !!value.can_read,
      can_add: !!value.can_add,
      can_update: !!value.can_update,
      can_remove: !!value.can_remove,
    }];
  });
  const [actorAdmin] = await authRepository.isAdmin(actorId);
  const [sessionActor] = await authRepository.getSessionUser(actorId);
  const [targetRole] = await roleRepository.getRole(roleId);

  if (targetRole?.is_admin && !actorAdmin?.is_admin) {
    throw new AppError("Only administrators can change an administrator role", 403);
  }

  if (!actorAdmin?.is_admin) {
    const { permissions: existingPermissions } = await permissionRepository.getPermissionGrid();
    const find = (role, pageId) => existingPermissions.find(row => row.role_id === role && row.page_id === pageId);

    for (const [pageId, value] of permissions) {
      const own = find(sessionActor?.role_id, pageId);
      const existing = find(roleId, pageId);

      for (const flag of ["can_read", "can_add", "can_update", "can_remove"]) {
        const enabling = value[flag] && !existing?.[flag];
        if (enabling && !own?.[flag]) {
          throw new AppError("You cannot grant permissions you do not have", 403);
        }
      }
    }
  }

  await permissionRepository.savePermissions(roleId, permissions);
  const [actor] = await userRepository.getUserName(actorId);
  await activityRepository.insertActivity({
    actorUserId: actorId,
    actor: actor?.name || "Unknown",
    description: "updated role page permissions",
    event: "permissions",
    subject: "Role #" + roleId,
  });
}
