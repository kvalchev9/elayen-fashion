CREATE TABLE "OrderPrivateNote" (
  "id" SERIAL NOT NULL,
  "orderId" INTEGER NOT NULL,
  "customerId" INTEGER NOT NULL,
  "body" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "OrderPrivateNote_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "OrderPrivateNote_orderId_createdAt_idx" ON "OrderPrivateNote"("orderId", "createdAt");
ALTER TABLE "OrderPrivateNote" ADD CONSTRAINT "OrderPrivateNote_orderId_fkey"
  FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "OrderPrivateNote" ADD CONSTRAINT "OrderPrivateNote_customerId_fkey"
  FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE CASCADE ON UPDATE CASCADE;
