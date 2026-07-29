import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { TokenType } from "@prisma/client";
import { db } from "@/lib/db";
import { isTokenAccessAllowed } from "@/lib/access-policy";

export { isTokenAccessAllowed } from "@/lib/access-policy";

const TOKEN_BYTES = 32;

function secret() {
  const value = process.env.EVENT_TOKEN_SECRET;
  if (!value || value.length < 32) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("EVENT_TOKEN_SECRET must contain at least 32 characters.");
    }
    return "development-only-secret-change-me-now";
  }
  return value;
}

export function generateAccessToken() {
  return randomBytes(TOKEN_BYTES).toString("base64url");
}

export function hashAccessToken(token: string) {
  return createHash("sha256").update(`${secret()}:${token}`).digest("hex");
}

export function tokenHashesMatch(token: string, storedHash: string) {
  const candidate = Buffer.from(hashAccessToken(token), "hex");
  const stored = Buffer.from(storedHash, "hex");
  return candidate.length === stored.length && timingSafeEqual(candidate, stored);
}

export async function authorizeToken(token: string, type: TokenType) {
  if (!token || token.length < 20) return null;
  const now = new Date();
  const access = await db.eventAccessToken.findUnique({
    where: { tokenHash: hashAccessToken(token) },
    include: { event: true },
  });
  if (!isTokenAccessAllowed(access, type, now)) {
    return null;
  }
  return access!.event;
}
