import { createHmac } from "node:crypto";
import { prisma } from "@/lib/prisma";

const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILED_ATTEMPTS = 5;

function getClientAddress(request: Request): string {
  const vercelAddress = request.headers.get("x-vercel-forwarded-for");
  const forwardedAddress = request.headers.get("x-forwarded-for");
  const address = (vercelAddress || forwardedAddress || request.headers.get("x-real-ip") || "unknown")
    .split(",")[0]
    .trim()
    .slice(0, 128);
  return address || "unknown";
}

export function getAdminIpHash(request: Request): string {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("ADMIN_SESSION_SECRET must contain at least 32 characters");
  }
  return createHmac("sha256", secret).update(getClientAddress(request)).digest("hex");
}

export async function getLoginBlock(ipHash: string): Promise<Date | null> {
  const record = await prisma.adminLoginAttempt.findUnique({ where: { ipHash } });
  if (record?.blockedUntil && record.blockedUntil.getTime() > Date.now()) {
    return record.blockedUntil;
  }
  return null;
}

export async function recordFailedAdminLogin(ipHash: string): Promise<Date | null> {
  const now = new Date();
  const resetBefore = new Date(now.getTime() - WINDOW_MS);
  const rows = await prisma.$queryRaw<Array<{ attempts: number; blockedUntil: Date | null }>>`
    INSERT INTO "AdminLoginAttempt"
      ("ipHash", "attempts", "windowStartedAt", "blockedUntil", "updatedAt")
    VALUES
      (${ipHash}, 1, ${now}, NULL, ${now})
    ON CONFLICT ("ipHash") DO UPDATE SET
      "attempts" = CASE
        WHEN "AdminLoginAttempt"."windowStartedAt" < ${resetBefore}
          OR ("AdminLoginAttempt"."blockedUntil" IS NOT NULL AND "AdminLoginAttempt"."blockedUntil" <= ${now})
        THEN 1
        ELSE "AdminLoginAttempt"."attempts" + 1
      END,
      "windowStartedAt" = CASE
        WHEN "AdminLoginAttempt"."windowStartedAt" < ${resetBefore}
          OR ("AdminLoginAttempt"."blockedUntil" IS NOT NULL AND "AdminLoginAttempt"."blockedUntil" <= ${now})
        THEN ${now}
        ELSE "AdminLoginAttempt"."windowStartedAt"
      END,
      "blockedUntil" = CASE
        WHEN "AdminLoginAttempt"."windowStartedAt" < ${resetBefore}
          OR ("AdminLoginAttempt"."blockedUntil" IS NOT NULL AND "AdminLoginAttempt"."blockedUntil" <= ${now})
        THEN NULL
        WHEN "AdminLoginAttempt"."attempts" + 1 >= ${MAX_FAILED_ATTEMPTS}
        THEN ${new Date(now.getTime() + WINDOW_MS)}
        ELSE "AdminLoginAttempt"."blockedUntil"
      END,
      "updatedAt" = ${now}
    RETURNING "attempts", "blockedUntil"
  `;
  return rows[0]?.blockedUntil && rows[0].blockedUntil.getTime() > now.getTime()
    ? rows[0].blockedUntil
    : null;
}

export async function clearAdminLoginFailures(ipHash: string): Promise<void> {
  await prisma.adminLoginAttempt.deleteMany({ where: { ipHash } });
}

export async function logAdminAuthEvent(ipHash: string, event: "success" | "failure" | "rate_limited"): Promise<void> {
  await prisma.adminAuthLog.create({ data: { ipHash, event } });
}
