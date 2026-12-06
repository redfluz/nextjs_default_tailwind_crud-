import { authRepository } from "../repositories/auth-repository.js";
import { permissionRepository } from "../repositories/permission-repository.js";
import { AppError } from "../errors.js";

export async function requireUser(userId) {
  const [result] = userId ? await authRepository.hasUser(userId) : [];
  if (!result?.found) throw new AppError("Sign in to continue", 401);
}

export async function requirePageAccess(userId, routePath, action) {
  await requireUser(userId);
  const [result] = await permissionRepository.hasPageAccess(userId, routePath, action);
  if (!result.allowed) throw new AppError("You do not have permission to perform this action", 403);
}
