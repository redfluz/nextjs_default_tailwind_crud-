import { deletePage, listPages, savePage } from "../services/page-service.js";
import { fail, idOf, json } from "../http.js";
import { pageAccess, requirePageAccess } from "../services/authorization-service.js";

export async function handlePages(request, route, method, userId) {
  if (route === "/pages/access" && method === "GET") {
    const routePath = new URL(request.url).searchParams.get("route") || "";
    if (!routePath) return fail("Provide a route");
    return json(await pageAccess(userId, routePath));
  }

  const match = /^\/pages(?:\/([^/]+))?$/.exec(route);
  if (!match) return null;

  const [, rawId] = match;
  const isCollection = rawId === undefined;
  const pageId = isCollection ? null : idOf(rawId);

  switch (method) {
    case "GET":
      if (!isCollection) return null;
      await requirePageAccess(userId, "/pages", "read");
      return json(await listPages());

    case "POST":
      if (!isCollection) return null;
      await requirePageAccess(userId, "/pages", "add");
      return json(await savePage(await request.json(), 0, userId));

    case "PUT":
      if (isCollection) return null;
      await requirePageAccess(userId, "/pages", "update");
      if (!pageId) return fail("Invalid page id");
      return json(await savePage(await request.json(), pageId, userId));

    case "DELETE":
      if (isCollection) return null;
      await requirePageAccess(userId, "/pages", "remove");
      await deletePage(pageId, userId);
      return new Response(null, { status: 204 });

    default:
      return null;
  }
}
