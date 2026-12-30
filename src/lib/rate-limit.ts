import { prisma } from "./prisma";

export async function cleanupExpiredRateLimits(): Promise<number> {
  const result = await prisma.rateLimitBucket.deleteMany({
    where: { resetAt: { lte: new Date() } },
  });
  return result.count;
}

export async function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): Promise<{ allowed: boolean; retryAfterSec: number }> {
  const now = new Date();
  const nextReset = new Date(now.getTime() + windowMs);

  // Probabilistic background cleanup (~10% of calls) so expired rows never accumulate
  if (Math.random() < 0.1) {
    cleanupExpiredRateLimits().catch(() => {});
  }

  const rows = await prisma.$queryRaw<{ count: number; resetAt: Date }[]>`
    INSERT INTO "RateLimitBucket" ("key", "count", "resetAt")
    VALUES (${key}, 1, ${nextReset})
    ON CONFLICT ("key") DO UPDATE
      SET "count" = CASE
            WHEN "RateLimitBucket"."resetAt" <= ${now} THEN 1
            ELSE "RateLimitBucket"."count" + 1
          END,
          "resetAt" = CASE
            WHEN "RateLimitBucket"."resetAt" <= ${now} THEN ${nextReset}
            ELSE "RateLimitBucket"."resetAt"
          END
    RETURNING "count", "resetAt"
  `;

  const row = rows[0];
  if (!row) return { allowed: true, retryAfterSec: 0 };

  if (row.count > limit) {
    const retryAfterSec = Math.max(1, Math.ceil((new Date(row.resetAt).getTime() - now.getTime()) / 1000));
    return { allowed: false, retryAfterSec };
  }

  return { allowed: true, retryAfterSec: 0 };
}
