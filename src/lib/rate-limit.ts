import { createHash } from "node:crypto";
import { db } from "./db";

export function clientKey(headers: Headers) {
  return (process.env.VERCEL === "1" ? headers.get("x-vercel-forwarded-for")?.split(",")[0].trim() : null) ||
    (process.env.TRUST_PROXY === "true" ? headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() : null) ||
    "direct";
}

export async function allowRate(scope: string, key: string, max: number, durationMs: number) {
  const now = new Date();
  const id = createHash("sha256").update(scope + ":" + key).digest("hex");
  const expiration = new Date(now.getTime() + durationMs);
  const rows = await db.$queryRaw<{ hits: number }[]>`
    INSERT INTO "RateLimit" ("key", "hits", "expiresAt")
    VALUES (${id}, 1, ${expiration})
    ON CONFLICT ("key") DO UPDATE SET
      "hits" = CASE WHEN "RateLimit"."expiresAt" <= ${now} THEN 1 ELSE LEAST("RateLimit"."hits" + 1, ${max + 1}) END,
      "expiresAt" = CASE WHEN "RateLimit"."expiresAt" <= ${now} THEN ${expiration} ELSE "RateLimit"."expiresAt" END
    RETURNING "hits"
  `;
  return rows[0].hits <= max;
}


