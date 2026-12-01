ALTER TABLE "Customer"
  ADD COLUMN "passwordResetHash" TEXT,
  ADD COLUMN "passwordResetExpiresAt" TIMESTAMP(3);

CREATE UNIQUE INDEX "Customer_passwordResetHash_key"
  ON "Customer"("passwordResetHash");
