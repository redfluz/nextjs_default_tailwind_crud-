import { cookies } from "next/headers";
import { io } from "next/cache";
import { sessionUserId } from "./session.js";

export const json = (data, status = 200) => Response.json(data, { status });
export const fail = (message, status = 400) => json({ error: message }, status);
export const idOf = value => /^\d+$/.test(String(value)) && Number(value) > 0 ? Number(value) : null;

export async function currentUserId() {
  const jar = await cookies();
  await io();
  return sessionUserId(jar.get("admin_session")?.value || "");
}


