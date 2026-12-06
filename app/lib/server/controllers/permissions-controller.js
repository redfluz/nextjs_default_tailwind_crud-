import { permissionGrid, savePermissions } from "../services/permission-service.js";
import { json } from "../http.js";
import { requirePageAccess } from "../services/authorization-service.js";

export async function handlePermissions(request, route, method, userId) {
  if (route !== "/page-permissions") return null;

  switch (method) {
    case "GET":
      await requirePageAccess(userId, route, "read");
      return json({ grid: await permissionGrid() });

    case "PUT":
      await requirePageAccess(userId, route, "update");
      await savePermissions(await request.json(), userId);
      return json({ saved: true });

    default:
      return null;
  }
}
