CREATE TABLE "AdminLoginAttempt" (
  "ipHash" TEXT NOT NULL,
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "windowStartedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "blockedUntil" TIMESTAMP(3),
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AdminLoginAttempt_pkey" PRIMARY KEY ("ipHash")
);

CREATE TABLE "AdminAuthLog" (
  "id" TEXT NOT NULL,
  "ipHash" TEXT NOT NULL,
  "event" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AdminAuthLog_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "AdminAuthLog_createdAt_idx" ON "AdminAuthLog"("createdAt");
CREATE INDEX "AdminAuthLog_ipHash_createdAt_idx" ON "AdminAuthLog"("ipHash", "createdAt");
