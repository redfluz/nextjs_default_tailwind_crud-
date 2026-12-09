import { cookies } from "next/headers";
import { authenticate, getCurrentUser, signOut } from "../services/auth-service.js";
import { fail, json } from "../http.js";
import { permissionRepository } from "../repositories/permission-repository.js";
import { signSession } from "../session.js";

function isSecureRequest(request) {
  const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0].trim();
  return forwardedProto === "https" || new URL(request.url).protocol === "https:";
}

export async function handleAuth(request, route, method, userId) {
  switch (`${method} ${route}`) {
    case "POST /auth/login": {
      let input;
      try { input = await request.json(); } catch { return fail("Enter your email and password"); }
      const user = await authenticate(String(input.email || ""), String(input.password || ""));
      if (!user) return fail("Email or password is incorrect", 401);

      const ttl = input.remember ? 30 * 86400 : 86400;
      (await cookies()).set("admin_session", signSession(user.id, Math.floor(Date.now() / 1000) + ttl), {
        httpOnly: true,
        sameSite: "lax",
        secure: isSecureRequest(request),
        path: "/",
        maxAge: ttl,
      });
      return json({ user });
    }

    case "GET /auth/me": {
      const user = await getCurrentUser(userId);
      if (!user) return fail("Sign in again", 401);
      return json({ user, role: user.role, is_admin: Boolean(user.is_admin), nav: await permissionRepository.nav(userId), unread_count: user.unread_count });
    }

    case "POST /auth/logout":
      await signOut(userId);
      (await cookies()).set("admin_session", "", {
        httpOnly: true,
        secure: isSecureRequest(request),
        path: "/",
        maxAge: 0,
      });
      return new Response(null, { status: 204 });

    default:
      return null;
  }
}
