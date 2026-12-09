import { authRepository } from "../repositories/auth-repository.js";
import { permissionRepository } from "../repositories/permission-repository.js";
import { AppError } from "../errors.js";

export async function requireUser(userId) {
  const [result] = userId ? await authRepository.hasUser(userId) : [];
  if (!result?.found) throw new AppError("Sign in to continue", 401);
}

export async function requirePageAccess(userId, routePath, action) {
  await requireUser(userId);
  const [admin] = await authRepository.isAdmin(userId);
  if (admin?.is_admin) return;
  const [result] = await permissionRepository.hasPageAccess(userId, routePath, action);
  if (!result.allowed) throw new AppError("You do not have permission to perform this action", 403);
}

export async function pageAccess(userId, routePath) {
  await requireUser(userId);
  const [admin] = await authRepository.isAdmin(userId);
  if (admin?.is_admin) {
    return { route_path: routePath, can_read: true, can_add: true, can_update: true, can_remove: true };
  }
  const [access] = await permissionRepository.pageAccess(userId, routePath);
  if (!access?.can_read) throw new AppError("Your role cannot read this page", 403);
  return access;
}
