CREATE TABLE "Customer" (
  "id" SERIAL NOT NULL,
  "name" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "passwordHash" TEXT NOT NULL,
  "emailVerifiedAt" TIMESTAMP(3),
  "emailVerificationHash" TEXT,
  "emailVerificationExpiresAt" TIMESTAMP(3),
  "verificationEmailSentAt" TIMESTAMP(3),
  "passwordResetHash" TEXT,
  "passwordResetExpiresAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Customer_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Customer_email_key" ON "Customer"("email");
CREATE UNIQUE INDEX "Customer_emailVerificationHash_key" ON "Customer"("emailVerificationHash");
CREATE UNIQUE INDEX "Customer_passwordResetHash_key" ON "Customer"("passwordResetHash");
