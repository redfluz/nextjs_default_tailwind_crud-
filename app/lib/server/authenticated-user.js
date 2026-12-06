import { currentUserId } from "./http.js";
import { authRepository } from "./repositories/auth-repository.js";

export async function getAuthenticatedUserId() {
  const userId = await currentUserId();
  if (!userId) return null;

  const [user] = await authRepository.hasUser(userId);
  return user?.found ? userId : null;
}
