import bcrypt from "bcryptjs";
import { activityRepository } from "../repositories/activity-repository.js";
import { roleRepository } from "../repositories/role-repository.js";
import { userRepository } from "../repositories/user-repository.js";
import { AppError } from "../errors.js";

export function listUsers() {
  return userRepository.listUsers();
}

export async function saveUser(input, id, actorId) {
  const name = String(input.name || "").trim();
  const email = String(input.email || "").trim();
  const roleName = String(input.role || "viewer").trim();
  const password = String(input.password || "");
  if (!name || !email) throw new AppError("Name and email are required");
  if (!id && password.length < 8) throw new AppError("Password must contain at least 8 characters");

  const [role] = await roleRepository.getRoleByName(roleName);
  if (!role) throw new AppError("Selected role does not exist");
  const savedPassword = password ? await bcrypt.hash(password, 10) : "";
  let userId = id;
  try {
    if (userId) await userRepository.updateUser({ id: userId, name, email, password: savedPassword, roleId: role.id });
    else userId = (await userRepository.insertUser({ name, email, password: savedPassword, roleId: role.id })).insertId;
  } catch {
    throw new AppError("Could not save user; check that the email is unique and the selected role exists");
  }

  const event = id ? "updated" : "created";
  const [actor] = await userRepository.getUserName(actorId);
  await activityRepository.insertActivity({
    actorUserId: actorId,
    actor: actor?.name || "Unknown",
    description: event + " user " + name,
    event,
    subject: "User #" + userId,
  });
  const [saved] = await userRepository.getSavedUser(userId);
  return saved;
}

export async function deleteUser(id, actorId) {
  if (!id) throw new AppError("Invalid user id");
  if (id === actorId) throw new AppError("You cannot delete the account you are signed in with");
  const [user] = await userRepository.getUserDeleteDetails(id);
  if (!user) throw new AppError("User not found", 404);
  await userRepository.deleteUser(id);
  const [actor] = await userRepository.getUserName(actorId);
  await activityRepository.insertActivity({
    actorUserId: actorId,
    actor: actor?.name || "Unknown",
    description: "deleted user " + user.name,
    event: "deleted",
    subject: "User #" + id,
  });
}
