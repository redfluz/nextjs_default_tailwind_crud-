import bcrypt from "bcryptjs";
import { activityRepository } from "../repositories/activity-repository.js";
import { authRepository } from "../repositories/auth-repository.js";

export async function authenticate(email, password) {
  const [user] = await authRepository.getUserForLogin(email.trim());
  if (!user || !await bcrypt.compare(password, user.password)) return null;
  delete user.password;
  await activityRepository.insertActivity({
    actorUserId: user.id,
    actor: user.name,
    description: "signed in",
    event: "login",
  });
  return user;
}

export async function getCurrentUser(id) {
  const [user] = await authRepository.getSessionUser(id);
  return user || null;
}

export async function signOut(id) {
  const [user] = await authRepository.getUserName(id);
  await activityRepository.insertActivity({
    actorUserId: id,
    actor: user?.name || "Unknown",
    description: "signed out",
    event: "logout",
  });
}
