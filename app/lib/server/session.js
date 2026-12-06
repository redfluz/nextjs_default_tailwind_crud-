import { createHmac, timingSafeEqual } from "node:crypto";

const key = () => process.env.APP_KEY || "local-development-key-change-me";

export function signSession(userId, expiresAt) {
  const payload = String(userId) + ":" + String(expiresAt);
  const signature = createHmac("sha256", key()).update(payload).digest("base64url");
  return Buffer.from(payload + ":" + signature).toString("base64url");
}

export function sessionUserId(value) {
  try {
    const [userIdText, expiryText, signature, ...extra] = Buffer.from(value, "base64url").toString().split(":");
    const userId = Number(userIdText);
    const expiresAt = Number(expiryText);
    const currentTime = Math.floor(Date.now() / 1000);
    if (extra.length || !Number.isSafeInteger(userId) || userId < 1 || expiresAt < currentTime) {
      return null;
    }
    const expected = Buffer.from(signSession(userId, expiresAt));
    const actual = Buffer.from(value);
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
      return null;
    }
    return userId;
  } catch {
    return null;
  }
}
