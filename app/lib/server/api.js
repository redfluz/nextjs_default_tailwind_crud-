import { handleActivity } from "./controllers/activity-controller.js";
import { handleAuth } from "./controllers/auth-controller.js";
import { handleMessages } from "./controllers/messages-controller.js";
import { handlePages } from "./controllers/pages-controller.js";
import { handlePermissions } from "./controllers/permissions-controller.js";
import { handleProfile } from "./controllers/profile-controller.js";
import { handleRoles } from "./controllers/roles-controller.js";
import { handleUsers } from "./controllers/users-controller.js";
import { currentUserId, fail } from "./http.js";
import { requireUser } from "./services/authorization-service.js";

async function authenticatedUserId() {
  const userId = await currentUserId();
  await requireUser(userId);
  return userId;
}

async function handleRequest(request, context) {
  const params = await context.params;
  const parts = params.path || [];
  const route = "/" + parts.join("/");
  const routeGroup = parts[0];
  const method = request.method;

  if (route === "/auth/login" && method === "POST") {
    return handleAuth(request, route, method, null);
  }

  let userId;
  try {
    userId = await authenticatedUserId();
  } catch (error) {
    return fail(error.message, error.status || 401);
  }

  if (routeGroup === "auth") {
    return handleAuth(request, route, method, userId);
  }
  if (routeGroup === "users") {
    return handleUsers(request, route, method, userId);
  }
  if (routeGroup === "roles") {
    return handleRoles(request, route, method, userId);
  }
  if (routeGroup === "pages") {
    return handlePages(request, route, method, userId);
  }
  if (routeGroup === "page-permissions") {
    return handlePermissions(request, route, method, userId);
  }
  if (routeGroup === "activity") {
    return handleActivity(route, method, userId);
  }
  if (routeGroup === "profile") {
    return handleProfile(request, route, method, userId);
  }
  if (["messages", "message-conversations", "conversations", "message-attachments"].includes(routeGroup)) {
    return handleMessages(request, route, method, userId);
  }
  return fail("Not found", 404);
}

export async function dispatch(request, context) {
  try {
    return await handleRequest(request, context);
  } catch (error) {
    console.error("API request failed:", error);
    return fail(error.message || "Request failed", error.status || 500);
  }
}
