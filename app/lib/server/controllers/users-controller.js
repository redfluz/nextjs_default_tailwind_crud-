import { deleteUser, listUsers, saveUser } from "../services/user-service.js";
import { fail, idOf, json } from "../http.js";
import { requirePageAccess } from "../services/authorization-service.js";

export async function handleUsers(request, route, method, userId) {
  const match = /^\/users(?:\/([^/]+))?$/.exec(route);
  if (!match) return null;

  const [, rawId] = match;
  const isCollection = rawId === undefined;
  const targetUserId = isCollection ? null : idOf(rawId);

  switch (method) {
    case "GET":
      if (!isCollection) return null;
      await requirePageAccess(userId, "/users", "read");
      return json(await listUsers());

    case "POST":
      if (!isCollection) return null;
      await requirePageAccess(userId, "/users", "add");
      return json(await saveUser(await request.json(), 0, userId));

    case "PUT":
      if (isCollection) return null;
      await requirePageAccess(userId, "/users", "update");
      if (!targetUserId) return fail("Invalid user id");
      return json(await saveUser(await request.json(), targetUserId, userId));

    case "DELETE":
      if (isCollection) return null;
      await requirePageAccess(userId, "/users", "remove");
      await deleteUser(targetUserId, userId);
      return new Response(null, { status: 204 });

    default:
      return null;
  }
}
