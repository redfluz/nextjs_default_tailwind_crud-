import bcrypt from "bcryptjs";
import { activityRepository } from "../repositories/activity-repository.js";
import { profileRepository } from "../repositories/profile-repository.js";
import { AppError } from "../errors.js";

export async function updateEmail(input, userId) {
  const email = String(input.email || "").trim();
  if (!email.includes("@")) throw new AppError("Enter a valid email");
  const [user] = await profileRepository.getProfile(userId);
  if (!user || !await bcrypt.compare(String(input.current_password || ""), user.password)) {
    throw new AppError("Current password is incorrect");
  }
  try {
    await profileRepository.updateEmail(userId, email);
  } catch {
    throw new AppError("Email is already in use");
  }
  await activityRepository.insertActivity({
    actorUserId: userId,
    actor: user.name,
    description: "updated account email",
    event: "updated",
    subject: "User #" + userId,
  });
}

export async function updatePassword(input, userId) {
  const password = String(input.password || "");
  if (password.length < 8 || password !== input.password_confirmation) {
    throw new AppError("Use at least 8 characters and make both new password fields match");
  }
  const [user] = await profileRepository.getProfile(userId);
  if (!user || !await bcrypt.compare(String(input.current_password || ""), user.password)) {
    throw new AppError("Current password is incorrect");
  }
  await profileRepository.updatePassword(userId, await bcrypt.hash(password, 10));
  await activityRepository.insertActivity({
    actorUserId: userId,
    actor: user.name,
    description: "changed account password",
    event: "updated",
    subject: "User #" + userId,
  });
}
