import { updateEmail, updatePassword } from "../services/profile-service.js";
import { json } from "../http.js";

export async function handleProfile(request, route, method, userId) {
  if (method !== "PATCH") return null;

  switch (route) {
    case "/profile/email":
      await updateEmail(await request.json(), userId);
      return json({ saved: true });

    case "/profile/password":
      await updatePassword(await request.json(), userId);
      return json({ saved: true });

    default:
      return null;
  }
}
