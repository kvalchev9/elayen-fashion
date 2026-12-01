ALTER TABLE "Order"
ADD COLUMN "viewedAt" TIMESTAMP(3);

-- Existing orders are historical and should not trigger the new-order badge.
UPDATE "Order"
SET "viewedAt" = CURRENT_TIMESTAMP
WHERE "viewedAt" IS NULL;

CREATE INDEX "Order_viewedAt_idx" ON "Order"("viewedAt");
