import { deleteRole, listRoles, saveRole } from "../services/role-service.js";
import { fail, idOf, json } from "../http.js";
import { requirePageAccess } from "../services/authorization-service.js";

export async function handleRoles(request, route, method, userId) {
  const match = /^\/roles(?:\/([^/]+))?$/.exec(route);
  if (!match) return null;

  const [, rawId] = match;
  const isCollection = rawId === undefined;
  const roleId = isCollection ? null : idOf(rawId);

  switch (method) {
    case "GET":
      if (!isCollection) return null;
      await requirePageAccess(userId, "/roles", "read");
      return json(await listRoles());

    case "POST":
      if (!isCollection) return null;
      await requirePageAccess(userId, "/roles", "add");
      return json(await saveRole(await request.json(), 0, userId));

    case "PUT":
      if (isCollection) return null;
      await requirePageAccess(userId, "/roles", "update");
      if (!roleId) return fail("Invalid role id");
      return json(await saveRole(await request.json(), roleId, userId));

    case "DELETE":
      if (isCollection) return null;
      await requirePageAccess(userId, "/roles", "remove");
      await deleteRole(roleId, userId);
      return new Response(null, { status: 204 });

    default:
      return null;
  }
}
